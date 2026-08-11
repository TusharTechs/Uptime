import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { CharacterEngineOptions, CharacterState } from "./types";

// No colon — this GLB's actual bone names are "mixamorigHead" etc., not the
// "mixamorig:Head" Mixamo's own naming docs/most tutorials use. Verified by
// enumerating every THREE.Bone in the loaded rig directly; getObjectByName
// with the colon silently returns null, which is why headBone/neckBone/
// hipsBone have always been null — the cursor-look head tracking and the
// Hips root-motion lock below have never actually run.
const HEAD_BONE = "mixamorigHead";
const NECK_BONE = "mixamorigNeck";
const HIPS_BONE = "mixamorigHips";

/** Max angular offset (radians) the head/neck are allowed to add on top of
 *  whatever the current clip is doing — kept small so it reads as "aware",
 *  never as tracking/staring. */
const LOOK_MAX_YAW = 0.35;
const LOOK_MAX_PITCH = 0.18;
const LOOK_LERP = 0.06;

export type FacingDirection = "left" | "right" | "forward";
/** Yaw (radians) applied to the facing pivot — a separate node from the
 *  Z-up corrective rotation, so turning to face a patrol direction is a
 *  clean rotation around the character's own vertical axis, not compounded
 *  with the one-time Z-up→Y-up correction.
 *
 *  Signs are swapped from the naive mapping (left: +90°, right: -90°) —
 *  with those signs the rig visibly walked toward the opposite screen-side
 *  from the direction `behavior.ts` actually requested. Confirmed fix, not
 *  a guess: verified against a live walk after swapping. */
const FACING_YAW: Record<FacingDirection, number> = {
  forward: 0,
  left: -Math.PI / 2,
  right: Math.PI / 2,
};
const FACING_LERP = 0.1;

/** Clips whose own baked Hips rotation is suppressed in `update()` — see the
 *  comment there. Just the two turn clips; walking/running keep their
 *  natural hip sway, which doesn't fight facingPivot the way a full ~90°+
 *  reorientation does. */
const HIPS_ROTATION_LOCK_STATES = new Set<CharacterState>(["turning_left", "turning_right"]);

/**
 * Thin, hand-rolled three.js wrapper around the Uptime resident GLB. No
 * React here on purpose — this is the reusable "engine" half described in
 * the brief; UptimeCharacter/CharacterStage own the React lifecycle and
 * scroll/DOM concerns, this owns the scene graph and clip playback only.
 */
export class CharacterEngine {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;

  private mixer!: THREE.AnimationMixer;
  private actions = new Map<CharacterState, THREE.AnimationAction>();
  private currentState: CharacterState | null = null;
  private readonly facingPivot = new THREE.Group();
  private facingTargetYaw = 0;
  private facingDirection: FacingDirection = "forward";
  private root!: THREE.Object3D;
  private headBone: THREE.Object3D | null = null;
  private neckBone: THREE.Object3D | null = null;
  private hipsBone: THREE.Object3D | null = null;
  private hipsBindPos = new THREE.Vector3();
  private hipsBindQuat = new THREE.Quaternion();

  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;

  private lookTarget = new THREE.Vector2(0, 0); // desired, normalized -1..1
  private lookCurrent = new THREE.Vector2(0, 0); // smoothed
  private lookActive = false;

  private disposed = false;

  constructor(private canvas: HTMLCanvasElement, private opts: CharacterEngineOptions) {
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    this.renderer.setClearColor(0x000000, 0); // fully transparent — no canvas "widget" box
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x2a2a2a, 1.6);
    this.dirLight = new THREE.DirectionalLight(0xffffff, 1.4);
    this.dirLight.position.set(1.5, 2.5, 2);
    this.scene.add(this.hemiLight, this.dirLight);
    this.scene.add(this.facingPivot);
    this.applyTheme(opts.isLightTheme);
  }

  async load(): Promise<void> {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(this.opts.glbUrl);

    this.root = gltf.scene;
    // Source was authored/exported Z-up; three.js is Y-up. Corrective rotation
    // only — geometry itself is untouched, so appearance stays exactly the
    // supplied asset. Lives on `root` permanently; `facingPivot` (the actual
    // scene child) is what setFacing() turns, so the two rotations never mix.
    this.root.rotation.x = -Math.PI / 2;
    this.facingPivot.add(this.root);

    // The model's own origin isn't necessarily under its horizontal center
    // (Mixamo-style rigs commonly aren't). facingPivot's Y rotation turns
    // around ITS origin — left uncorrected, that swings the whole character
    // through an arc in world space instead of turning it in place, which
    // reads as the model shrinking/sliding mid-turn (it's actually moving
    // off-camera-center and further from the camera for a frame or two).
    // Recentering `root` horizontally under facingPivot's origin makes the
    // rotation a clean turn around the character's own vertical axis.
    const preCenterBox = new THREE.Box3().setFromObject(this.root);
    const preCenter = new THREE.Vector3();
    preCenterBox.getCenter(preCenter);
    this.root.position.x -= preCenter.x;
    this.root.position.z -= preCenter.z;

    this.headBone = this.root.getObjectByName(HEAD_BONE) ?? null;
    this.neckBone = this.root.getObjectByName(NECK_BONE) ?? null;
    this.hipsBone = this.root.getObjectByName(HIPS_BONE) ?? null;
    if (this.hipsBone) {
      this.hipsBindPos.copy(this.hipsBone.position);
      this.hipsBindQuat.copy(this.hipsBone.quaternion);
    }

    this.mixer = new THREE.AnimationMixer(this.root);
    for (const clip of gltf.animations) {
      const action = this.mixer.clipAction(clip);
      this.actions.set(clip.name as CharacterState, action);
    }

    this.frameCamera();
  }

  /** Frames the camera on the loaded model's bounding box so it fills the
   *  canvas the same way regardless of exact model dimensions, without any
   *  manual per-model tuning. Bind pose only — no animation has played yet
   *  at the point this runs (right after load), so the plain, non-precise
   *  box is exactly right here. */
  private frameCamera() {
    const box = new THREE.Box3().setFromObject(this.root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const center = new THREE.Vector3();
    box.getCenter(center);

    const dist = Math.max(size.y, size.x) * 2.1 + 0.4;
    this.camera.position.set(center.x, center.y + size.y * 0.08, center.z + dist);
    this.camera.lookAt(center.x, center.y, center.z);
    this.camera.updateProjectionMatrix();
  }

  applyTheme(isLightTheme: boolean) {
    // Light palette is a brighter page, so the character needs a touch more
    // fill to avoid reading as a dark silhouette against it.
    this.hemiLight.intensity = isLightTheme ? 2.0 : 1.6;
    this.dirLight.intensity = isLightTheme ? 1.7 : 1.4;
  }

  resize(width: number, height: number) {
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  /** Whether `state`'s clip actually exists in whatever GLB got loaded —
   *  lets a caller filter a wishlist of states down to what's real instead
   *  of relying on `playState` silently no-op'ing on a miss. */
  hasClip(state: CharacterState): boolean {
    return this.actions.has(state);
  }

  /**
   * Crossfades to `state`. Returns a promise that resolves once a one-shot
   * clip (wave/react/surprised/excited/walk/run) finishes, or resolves
   * immediately for looping rest states (idle/sitting/sleeping/looking_around).
   */
  playState(state: CharacterState, fadeSeconds = 0.35): Promise<void> {
    const next = this.actions.get(state);
    if (!next) return Promise.resolve();
    if (this.currentState === state) return Promise.resolve();

    const prevState = this.currentState;
    const prev = prevState ? this.actions.get(prevState) : undefined;

    const looping = LOOPING_STATES.has(state);
    next.reset();
    next.setLoop(looping ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    next.clampWhenFinished = !looping;
    next.enabled = true;
    next.setEffectiveWeight(1);

    if (prev && prev !== next) {
      next.crossFadeFrom(prev, fadeSeconds, true);
    }
    next.play();
    this.currentState = state;

    if (looping) return Promise.resolve();

    return new Promise((resolve) => {
      const onFinished = (e: { action: THREE.AnimationAction }) => {
        if (e.action !== next) return;
        this.mixer.removeEventListener("finished", onFinished);
        resolve();
      };
      this.mixer.addEventListener("finished", onFinished);
    });
  }

  /**
   * Starts `state` looping indefinitely (LoopRepeat), crossfading from
   * whatever's currently playing. Doesn't wait for anything — the clip
   * keeps looping until something else calls `playState`/`startLoop`
   * again. `LivingBehavior` pairs this with its own physics tick: the walk
   * loop starts here and stops via a plain `playState` once the physics
   * says the body has actually arrived, rather than this call being handed
   * a precomputed on-screen duration to wait out itself.
   */
  startLoop(state: CharacterState, fadeSeconds = 0.3) {
    const next = this.actions.get(state);
    if (!next) return;

    const prevState = this.currentState;
    const prev = prevState ? this.actions.get(prevState) : undefined;

    next.reset();
    next.setLoop(THREE.LoopRepeat, Infinity);
    next.clampWhenFinished = false;
    next.enabled = true;
    next.setEffectiveWeight(1);

    if (prev && prev !== next) {
      next.crossFadeFrom(prev, fadeSeconds, true);
    }
    next.play();
    this.currentState = state;
  }

  /** Normalized -1..1 cursor position relative to the character's own
   *  on-screen bounds; null clears the look target back to neutral. */
  setLookTarget(nx: number | null, ny: number | null) {
    if (nx === null || ny === null) {
      this.lookActive = false;
      return;
    }
    this.lookActive = true;
    this.lookTarget.set(THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1));
  }

  /** Turns the whole body to face a patrol direction or back to the camera.
   *  Eased in `update()`, not snapped — reads as a turn, not a teleport. */
  setFacing(direction: FacingDirection) {
    this.facingTargetYaw = FACING_YAW[direction];
  }

  /**
   * Turns to face `direction` the way a body actually turns — a real
   * "Left/Right Turn 90" clip (shuffling feet, weight shift), not just the
   * whole rig sliding around on a yaw lerp. Falls back to the yaw-only turn
   * (still applied via `setFacing`, always) if this GLB build doesn't have
   * turn clips, so it degrades gracefully on older asset builds. Resolves
   * once the turn clip finishes; a no-op if already facing `direction`.
   */
  async turnTo(direction: FacingDirection): Promise<void> {
    const from = this.facingDirection;
    this.facingDirection = direction;
    this.setFacing(direction);
    if (from === direction) return;

    const turningRight = direction === "right" || (direction === "forward" && from === "left");
    const clip: CharacterState = turningRight ? "turning_right" : "turning_left";
    if (!this.actions.has(clip)) return;
    await this.playState(clip, 0.2);
  }

  update(dt: number) {
    if (this.disposed) return;
    this.mixer.update(dt);

    this.facingPivot.rotation.y = THREE.MathUtils.lerp(
      this.facingPivot.rotation.y,
      this.facingTargetYaw,
      FACING_LERP,
    );

    // Lock baked horizontal drift on Hips so on-screen displacement is fully
    // owned by the scroll-driven CSS transform on the container, not the
    // clip's own motion — for every state, not just the walk/run/turn
    // clips: a "lie down to sleep" transition can shift the whole rig just
    // as much as a walk cycle's stride, and this is a no-op for any clip
    // that doesn't touch Hips X/Z anyway. Y is left alone on purpose —
    // that's what lets sitting/sleeping/etc. actually look lower than
    // standing instead of floating at standing height. (An earlier version
    // scoped this to just the 4 locomotion states — moot at the time,
    // since `hipsBone` was always null before the bone-name fix above, so
    // the lock silently never ran for *any* state regardless of scope.)
    if (this.hipsBone) {
      this.hipsBone.position.x = this.hipsBindPos.x;
      this.hipsBone.position.z = this.hipsBindPos.z;
    }

    // The turning_left/turning_right clips bake their own ~90°+ rotation
    // into Hips (Mixamo's root bone) on top of whatever facingPivot.rotation
    // is doing above — two independent rotation sources compounding into a
    // body that ends up facing somewhere other than the intended direction
    // (visibly: walking one way while translating the other). facingPivot's
    // yaw is the one thing driving *where the character actually needs to
    // end up facing* (it's what the walk/run loop afterward relies on too),
    // so the clip's own Hips rotation is locked to bind here — the clip's
    // legs/arms/spine still play normally for the shuffle-turn flavor, just
    // without contributing a second, conflicting whole-body turn.
    if (this.hipsBone && this.currentState && HIPS_ROTATION_LOCK_STATES.has(this.currentState)) {
      this.hipsBone.quaternion.copy(this.hipsBindQuat);
    }

    // Smoothly ease toward the desired look offset (or back to neutral),
    // then apply as a small additive rotation on top of whatever the
    // current clip already did to the neck/head this frame.
    const target = this.lookActive ? this.lookTarget : ZERO;
    this.lookCurrent.lerp(target, LOOK_LERP);

    if (this.headBone) {
      this.headBone.rotation.y += this.lookCurrent.x * LOOK_MAX_YAW * 0.6;
      this.headBone.rotation.x += -this.lookCurrent.y * LOOK_MAX_PITCH * 0.6;
    }
    if (this.neckBone) {
      this.neckBone.rotation.y += this.lookCurrent.x * LOOK_MAX_YAW * 0.4;
      this.neckBone.rotation.x += -this.lookCurrent.y * LOOK_MAX_PITCH * 0.4;
    }
  }

  render() {
    if (this.disposed) return;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.mixer?.stopAllAction();
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          for (const key of Object.keys(m) as (keyof THREE.Material)[]) {
            const val = m[key];
            if (val && typeof val === "object" && "isTexture" in val) {
              (val as THREE.Texture).dispose();
            }
          }
          m.dispose();
        }
      }
    });
    this.renderer.dispose();
  }
}

const ZERO = new THREE.Vector2(0, 0);
const LOOPING_STATES = new Set<CharacterState>(["idle", "sitting", "sleeping", "looking_around"]);
