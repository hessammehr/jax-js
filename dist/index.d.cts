import "node:module";

//#region rolldown:runtime
//#endregion
//#region src/pprint.d.ts
/** General class for pretty-printing expressions with indentation. */
declare class PPrint {
  readonly indents: number[];
  readonly lines: string[];
  constructor(indents: number[], lines: string[]);
  /** Add a fixed amount of indentation to each line. */
  indent(spaces: number): PPrint;
  /** Concatenate pretty-printed expressions with newlines. */
  concat(...items: PPrint[]): PPrint;
  /** Stack one block to the right of another one, sharing 1 common line. */
  stack(other: PPrint): PPrint;
  /** Combine this block of lines into a formatted string. */
  toString(): string;
  static pp(s: Stringable): PPrint;
}
interface Stringable {
  toString(): string;
}
//#endregion
//#region src/shape.d.ts
/** @inline */
type Pair = [number, number];
/**
 * A multidimensional view into memory. An array can be thought of as the
 * combination of a linear buffer of memory, along with a `View`.
 *
 * Formula for getting a data point is basically:
 *   1. Check if ∀i. 0 <= dim[i] < shape[i], otherwise out of bounds.
 *   2. If mask exists, and ∃i. dim[i] ∉ mask[i], return 0.
 *   2. Otherwise, look at this memory address: offset + ∑(strides[i] * dim[i]).
 */
declare class View {
  #private;
  /** The shape of the view (size of each dimension). */
  readonly shape: number[];
  /** How many indices to move in buffer for each hop in one dimension. */
  readonly strides: number[];
  /** Offset from the start of the buffer. */
  readonly offset: number;
  /** Masked out subarray where data is read. All other data is zeroed. */
  readonly mask: Pair[] | null;
  private constructor();
  static create(shape: number[], strides?: number[], offset?: number, mask?: Pair[] | null): View;
  get ndim(): number;
  get size(): number;
  /** Whether this is a default, contiguous, unaltered view of the data (identity). */
  get contiguous(): boolean;
  /** Return the range of data being indexed in this view, or [0, 0] if none. */
  dataRange(): [number, number];
  /** Produce an AluExp for evaluating this view at an index. */
  toAluExp(idxs: AluExp[]): [AluExp, AluExp];
  /**
   * Try to compose this view with another one. `this` view is applied first,
   * followed by the argument. If this is not possible for the specific views,
   * return `null` instead.
   *
   * If composable, return a combined view with the same shape as `v1`.
   *
   * This is very tricky. The shapes of v1 and v2 may be different, and in that
   * case, we do some math to figure out whether they're compatible.
   */
  compose(v1: View): View | null;
  /** Attempt to simplify this view into a smaller reshaped form. */
  minify(): View;
  /** Pad the view with zeros on each dimension. */
  pad(arg: Pair[]): View;
  /** Shrink the view by taking a subarray. */
  shrink(arg: Pair[]): View;
  /** Expand one or more axes with length "1" by repeating the data. */
  expand(newShape: number[]): View;
  /** Permute the axes of an array. */
  permute(axis: number[]): View;
  /** Flip (reverse) one or more axes of the view. */
  flip(arg: boolean[]): View;
  /** Reshape the view into a new shape. */
  reshape(newShape: number[]): View | null;
}
/**
 * Find position of `offset` in each dimension within an existing shape. Like
 * `numpy.unravel_index` in behavior.
 */

/**
 * Array shape after applying movement operations, as a series of views.
 *
 * Each view is applied, then treated as if it were a contiguous array of its
 * shape, then used as the virtual buffer for the next view.
 */
declare class ShapeTracker {
  readonly views: View[];
  constructor(views: View[]);
  /** Compose this shape tracker with another, applying it after this one. */
  compose(other: ShapeTracker): ShapeTracker;
  static fromShape(shape: number[]): ShapeTracker;
  get contiguous(): boolean;
  get consecutive(): boolean;
  get lastStrides(): number[];
  get shape(): number[];
  get size(): number;
  toAluExp(idxs: AluExp[]): [AluExp, AluExp];
  simplify(): ShapeTracker;
  pad(arg: Pair[]): ShapeTracker;
  shrink(arg: Pair[]): ShapeTracker;
  expand(newShape: number[]): ShapeTracker;
  permute(axis: number[]): ShapeTracker;
  flip(arg: boolean[]): ShapeTracker;
  reshape(newShape: number[]): ShapeTracker;
  /** Broadcast along the given new axes, then expand the shape. */
  broadcast(newShape: number[], axis: number[]): ShapeTracker;
  /**
   * Repeat data in each axis by a positive number of repetitions.
   *
   * - If `tile` is true (default): [1, 2, 3] -> [1, 2, 3, 1, 2, 3].
   * - If `tile` is false: [1, 2, 3] -> [1, 1, 2, 2, 3, 3].
   */
  repeat(reps: number[], tile?: boolean): ShapeTracker;
  /** Move axis i to axis j. */
  moveaxis(i: number, j: number): ShapeTracker;
  /** Like pad(), but allows for negative values. */
  padOrShrink(arg: Pair[]): ShapeTracker;
}
//#endregion
//#region src/utils.d.ts
/**
 * Set the debug level for verbose logging.
 *
 * 1. JIT compile logs
 * 2. Shader code
 * 3. Expressions and metadata
 * 4. JIT programs, tuning details
 * 5. Most verbose operation traces
 *
 * This is an experimental API and may change in behavior. Do not rely on this
 * in production.
 */
declare function setDebug(level: number): void;
/** @inline */
type RecursiveArray<T> = T | RecursiveArray<T>[];
interface FpHashable {
  hash(state: FpHash): void;
}
/**
 * Polynomial hashes modulo p are good at avoiding collisions in expectation.
 * Probability-wise, it's good enough to be used for something like
 * deduplicating seen compiler expressions, although it's not adversarial.
 *
 * See https://en.wikipedia.org/wiki/Lagrange%27s_theorem_(number_theory)
 */
declare class FpHash {
  #private;
  value: bigint;
  update(x: string | boolean | number | bigint | null | undefined | FpHashable): this;
  static hash(...values: (string | boolean | number | bigint | null | undefined | FpHashable)[]): bigint;
}
/** Run a function while caching it inline inside a `Map`. */
//#endregion
//#region src/alu.d.ts
/** A numerical data type for array contents. */
declare enum DType {
  Float32 = "float32",
  Int32 = "int32",
  Uint32 = "uint32",
  Bool = "bool",
  Float16 = "float16",
}
/** @inline */
type DataArray = Float32Array<ArrayBuffer> | Int32Array<ArrayBuffer> | Uint32Array<ArrayBuffer> | Float16Array<ArrayBuffer>;
/**
 * Promote two dtypes to their join according to the type lattice.
 *
 * When performing operations between arrays of different types, we need to
 * promote both operands to a common type that can represent values from both
 * input types. This follows JAX's type promotion rules.
 *
 * **Type lattice:**
 * ```text
 * bool -> uint32 -> int32 -> float16 -> float32
 *  weakType --^
 * ```
 *
 * `weakType` represents weakly typed arrays. These are created for JS numbers,
 * which default to float32 but "weak" so they cast to the dtype of any array
 * they are first combined with, except `bool`.
 *
 * **Examples:**
 * - `promoteTypes(bool, int32) → int32`
 * - `promoteTypes(uint32, int32) → int32`
 * - `promoteTypes(int32, float16) → float16`
 * - `promoteTypes(float16, float32) → float32`
 * - `promoteTypes(uint32, float32) → float32`
 */
declare function promoteTypes(dtype1: DType, dtype2: DType): DType;
/**
 * Mathematical expression on scalar values.
 *
 * This is similiar to and based on tinygrad's UOp class, but it's more specific
 * to just math on scalars. We're doing this to avoid the complexity of a full
 * graph rewrite engine.
 */
declare class AluExp implements FpHashable {
  #private;
  readonly op: AluOp;
  readonly dtype: DType;
  readonly src: AluExp[];
  readonly arg: any;
  constructor(op: AluOp, dtype: DType, src: AluExp[], arg?: any);
  static add(a: AluExp, b: AluExp): AluExp;
  static sub(a: AluExp, b: AluExp): AluExp;
  static mul(a: AluExp, b: AluExp): AluExp;
  static idiv(a: AluExp, b: AluExp): AluExp;
  static mod(a: AluExp, b: AluExp): AluExp;
  static min(a: AluExp, b: AluExp): AluExp;
  static max(a: AluExp, b: AluExp): AluExp;
  static sin(a: AluExp): AluExp;
  static cos(a: AluExp): AluExp;
  static asin(a: AluExp): AluExp;
  static atan(a: AluExp): AluExp;
  static exp(a: AluExp): AluExp;
  static log(a: AluExp): AluExp;
  static sqrt(a: AluExp): AluExp;
  static reciprocal(a: AluExp): AluExp;
  static cast(dtype: DType, a: AluExp): AluExp;
  static bitcast(dtype: DType, a: AluExp): AluExp;
  static threefry2x32(k0: AluExp, k1: AluExp, c0: AluExp, c1: AluExp, mode?: "xor" | 0 | 1): AluExp;
  static cmplt(a: AluExp, b: AluExp): AluExp;
  static cmpne(a: AluExp, b: AluExp): AluExp;
  static where(cond: AluExp, a: AluExp, b: AluExp): AluExp;
  static const(dtype: DType, value: any): AluExp;
  static special(dtype: DType, name: string, n: number): AluExp;
  static variable(dtype: DType, name: string): AluExp;
  static globalIndex(dtype: DType, gid: number, len: number, bufidx: AluExp): AluExp;
  static globalView(dtype: DType, gid: number, st: ShapeTracker, indices: AluExp[]): AluExp;
  static f32(value: number): AluExp;
  static i32(value: number): AluExp;
  static u32(value: number): AluExp;
  static bool(value: boolean): AluExp;
  static f16(value: number): AluExp;
  not(): AluExp;
  /** Compute a reasonable expression hash with low collision rate. */
  getHash(): bigint;
  hash(state: FpHash): void;
  /** Substitute variables in this AluExp to values. */
  substitute(variables: Record<string, AluExp>): AluExp;
  /** Reindex gid values in this expression as needed. */
  reindexGids(gidMap: Map<number, number>): AluExp;
  get min(): number;
  get max(): number;
  /** Largest known integer that divides self. */
  constFactor(): number;
  /**
   * Checks if divisible by an integer v and returns the quotient if it is, or
   * `null` if it's not divisible.
   */
  divides(v: number): AluExp | null;
  /**
   * Get all expressions by deeply matching an operation.
   *
   * For example: `((2+(3*5))+4).splitOp(+) -> [2,(3*5),4]`.
   */
  splitOp(sep: AluOp): IterableIterator<AluExp>;
  /**
   * Simplify the expression by replacing any known patterns and deduping
   * identical subexpressions.
   */
  simplify(cache?: Map<bigint, AluExp>): AluExp;
  /** Resolve this to a value, or `undefined` if not possible. */
  resolve(): any | undefined;
  /**
   * Evaluate the expression on CPU, returning the result.
   *
   * Typically you would compile the AluExp as a representation to a lower-level
   * language. This is just to define the semantics and help debug.
   *
   * Note that the representation of Bool is as a number (0 or 1) here.
   */
  evaluate(context: Record<string, any>, globals?: (gid: number, bufidx: number) => any): number;
  /** Get this expression in debug format as a string. */
  toString(): string;
  /** Generic fold() operation with a reducer over the expression tree. */
  fold<T = void>(reducer: (exp: AluExp, mappedSrc: T[]) => T): T;
  /** Check if any expression in the tree satisfies a predicate. */
  some(predicate: (exp: AluExp) => boolean): boolean;
  /** Rewrite the expression recursively using a visitor. */
  rewrite(visitor: (exp: AluExp) => AluExp | undefined | null): AluExp;
  /** Collect all nodes that satisfy a predicate. */
  collect(predicate: (exp: AluExp) => boolean): AluExp[];
  /** Produce a list of all distinct AluOp in this expression. */
  distinctOps(): Set<AluOp>;
  /** Rewrite GlobalView operations to GlobalIndex operations. */
  rewriteGlobalViews(): AluExp;
}
/** Symbolic form for each mathematical operation. */
declare enum AluOp {
  Add = "Add",
  Sub = "Sub",
  Mul = "Mul",
  Idiv = "Idiv",
  Mod = "Mod",
  Min = "Min",
  Max = "Max",
  Sin = "Sin",
  Cos = "Cos",
  Asin = "Asin",
  Atan = "Atan",
  Exp = "Exp",
  Log = "Log",
  Sqrt = "Sqrt",
  Reciprocal = "Reciprocal",
  Cast = "Cast",
  Bitcast = "Bitcast",
  Cmplt = "Cmplt",
  Cmpne = "Cmpne",
  Where = "Where",
  // Ternary operator: `cond ? a : b`
  Threefry2x32 = "Threefry2x32",
  // PRNG operation, arg = 'xor' | 0 | 1
  Const = "Const",
  // arg = value
  Special = "Special",
  // arg = [variable, n]
  Variable = "Variable",
  // arg = variable
  GlobalIndex = "GlobalIndex",
  // arg = [gid, len]; src = [bufidx]
  GlobalView = "GlobalView",
}
/**
 * Description of a kernel to be compiled.
 *
 * Each of these can be processed by a backend into some lower-level
 * representation. It consists of one or more fused operations, optionally
 * indexing into a buffer.
 */
declare class Kernel implements FpHashable {
  /** Number of global arguments / arrays. */
  readonly nargs: number;
  /** Size of the result array in element count. */
  readonly size: number;
  /** Expression to be evaluated. */
  readonly exp: AluExp;
  /** Optional reduction to be performed. */
  readonly reduction?: Reduction | undefined;
  constructor(/** Number of global arguments / arrays. */
  nargs: number, /** Size of the result array in element count. */
  size: number, /** Expression to be evaluated. */
  exp: AluExp, /** Optional reduction to be performed. */
  reduction?: Reduction | undefined);
  hash(state: FpHash): void;
  pprint(): PPrint;
  toString(): string;
  /** The dtype of the values output by this kernel. */
  get dtype(): DType;
  /** The number of bytes in the output array when evaluating this kernel. */
  get bytes(): number;
}
/**
 * Description of a reduction.
 *
 * The strategy of jax-js backends is to either handle a standard operation that
 * is dispatched in a vectorized way over an array, or to reduce over one axis
 * of some computation. This is a description of the reduction.
 *
 * Reduction only supports a few operations, and only over one axis. Users can
 * always `flatten()` the array before reducing if needed.
 *
 * The backend is responsible for implementing the reduction in a way that
 * minimizes the number of global memory loads, for efficiency. This involves
 * passing through some optimization strategy. But optimizations are not coded
 * at this level since they depend on GPU, versus CPU or Wasm.
 */
declare class Reduction implements FpHashable {
  /** Data type of the values being reduced over. */
  readonly dtype: DType;
  /** Operation to perform. Only ops in `AluGroup.Reduce` are supported. */
  readonly op: AluOp;
  /** Size of the reduction axis. */
  readonly size: number;
  /** Follow-up expression defined with the "acc" variable, defaults to identity. */
  readonly epilogue: AluExp;
  constructor(/** Data type of the values being reduced over. */
  dtype: DType, /** Operation to perform. Only ops in `AluGroup.Reduce` are supported. */
  op: AluOp, /** Size of the reduction axis. */
  size: number, /** Follow-up expression defined with the "acc" variable, defaults to identity. */
  epilogue?: AluExp);
  hash(state: FpHash): void;
  toString(): string;
  /** Get the identity for this reduction operation. */
  get identity(): any;
  /** Evaluate this operation on CPU. */
  evaluate(...values: any): any;
}
/** Expression for accessing `indices` in input array with the given shape. */
//#endregion
//#region src/backend.d.ts
type Device = "cpu" | "wasm" | "webgpu";
declare const devices: Device[];
/** Configure the default device for arrays. */
declare function defaultDevice(device?: Device): Device;
/**
 * Initialize `jax-js` library backends.
 *
 * By default, this will initialize all available backends. If one or more
 * backends is provided, only attempt to initialize those. Returns a list of
 * available backends.
 */
declare function init(...devicesToInit: Device[]): Promise<Device[]>;
/** Retrieve a backend that has been initialized. */

/** Unique identifier for an allocated, on-device buffer. */
type Slot = number;
/** A device backend. */
interface Backend {
  /** The name of the backend as a string. */
  readonly type: Device;
  /** Maximum number of arguments per dispatched kernel. */
  readonly maxArgs: number;
  /** Allocate a new slot with reference count 1. */
  malloc(size: number, initialData?: Uint8Array): Slot;
  /** Increment the reference count of the slot. */
  incRef(slot: Slot): void;
  /**
   * Decrement the reference count of the slot. If the reference count reaches
   * zero, it is freed. This should throw if the slot was already freed.
   */
  decRef(slot: Slot): void;
  /** Read a range of bytes from a buffer. */
  read(slot: Slot, start?: number, count?: number): Promise<Uint8Array<ArrayBuffer>>;
  /** Read a range of bytes from a buffer, blocking variant. */
  readSync(slot: Slot, start?: number, count?: number): Uint8Array<ArrayBuffer>;
  /** Prepare an expression to be executed later. */
  prepare(kernel: Kernel): Promise<Executable>;
  /** Prepare an expression to be executed later, blocking variant. */
  prepareSync(kernel: Kernel): Executable;
  /**
   * Run a backend operation that was previously prepared.
   *
   * The operation may not run immediately, but operations are guaranteed to run
   * in the dispatch order. Also, `read()` will wait for all pending operations
   * on that slot to finish.
   */
  dispatch(exe: Executable, inputs: Slot[], outputs: Slot[]): void;
}
declare class Executable<T = any> {
  readonly kernel: Kernel;
  /** Extra data specific to the backend running this kernel. */
  readonly data: T;
  constructor(kernel: Kernel, /** Extra data specific to the backend running this kernel. */
  data: T);
}
declare namespace tree_d_exports {
  export { JsTree, JsTreeDef, MapJsTree, NodeType, dispose, flatten, leaves, map, ref, structure, unflatten };
}
declare enum NodeType {
  Array = "Array",
  Object = "Object",
  Leaf = "Leaf",
}
/** Analog to the JAX "pytree" object, but for JavaScript. */
type JsTree<T> = T | JsTree<T>[] | {
  [key: string]: JsTree<T>;
};
type Same<X, Y> = (<T>() => T extends X ? 1 : 2) extends (<T>() => T extends Y ? 1 : 2) ? true : false;
type MappedJsTree<T, A, B> = T extends A ? B : T extends globalThis.Array<infer U> ? number extends T["length"] ? MapJsTree<U, A, B>[] : { [K in keyof T]: MapJsTree<T[K], A, B> } : { [K in keyof T]: MapJsTree<T[K], A, B> };
/** @ignore Convert a subtype of JsTree<A> into a JsTree<B>, with the same structure. */
type MapJsTree<T, A, B> = Same<A, B> extends true ? T : MappedJsTree<T, A, B>;
/** Represents the structure of a JsTree. */
declare class JsTreeDef {
  readonly nodeType: NodeType;
  readonly nodeMetadata: any;
  readonly childTreedefs: JsTreeDef[];
  static leaf: JsTreeDef;
  constructor(nodeType: NodeType, nodeMetadata: any,
  // Must be comparable with deepEqual.
  childTreedefs: JsTreeDef[]);
  /** Returns a string representation of this tree definition. */
  toString(root?: boolean): string;
  /** Compare this tree definition with another. */
  equals(other: JsTreeDef): boolean;
}
/** Flatten a structured object, returning the tree definition. */
declare function flatten<T>(tree: JsTree<T>): [T[], JsTreeDef];
/** Get the leaves of a tree. */
declare function leaves<T>(tree: JsTree<T>): T[];
/** Get the treedef for a tree. */
declare function structure<T>(tree: JsTree<T>): JsTreeDef;
/** Reconstruct a structured object from the flattened representation. */
declare function unflatten<T>(treedef: JsTreeDef, leaves: Iterable<T>): JsTree<T>;
/** Maps a multi-input function over pytree args to produce a new pytree. */
declare function map<T, U, Tree extends JsTree<T>>(fn: (...args: T[]) => U, tree: Tree, ...rest: Tree[]): MapJsTree<Tree, T, U>;
/** Take a reference of every array in a tree. */
declare function ref<Tree extends JsTree<Array>>(tree: Tree): Tree;
/** Dispose every array in a tree. */
declare function dispose<Tree extends JsTree<Array>>(tree: Tree | null | undefined): void;
//#endregion
//#region src/frontend/convolution.d.ts
/** Definition of a general dilated convolution. Should be valid on creation. */
interface ConvParams {
  strides: number[];
  padding: [number, number][];
  lhsDilation: number[];
  rhsDilation: number[];
}
/**
 * Check that the shapes and parameters passed to convolution are valid.
 *
 * If the check succeeds, returns the output shape.
 */

//#endregion
//#region src/frontend/core.d.ts
/**
 * Frontend primitive operations, which are lowered into Kernel objects before
 * being dispatched to the backend.
 *
 * Any operation between arrays can be described in these parts. This is also
 * the set of primitives that can occur in Jaxpr programs, and the level at
 * which transformations like vmap, grad, and jvp occur. They are loosely based
 * on [XLA](https://openxla.org/xla/operation_semantics).
 *
 * All n-ary operations support broadcasting, with NumPy semantics.
 */
declare enum Primitive {
  Add = "add",
  Mul = "mul",
  Idiv = "idiv",
  Neg = "neg",
  Reciprocal = "reciprocal",
  StopGradient = "stop_gradient",
  Cast = "cast",
  Bitcast = "bitcast",
  RandomBits = "random_bits",
  Sin = "sin",
  Cos = "cos",
  Asin = "asin",
  Atan = "atan",
  Exp = "exp",
  Log = "log",
  Sqrt = "sqrt",
  Min = "min",
  Max = "max",
  Reduce = "reduce",
  Dot = "dot",
  // sum(x*y, axis=-1)
  Conv = "conv",
  // see lax.conv_general_dilated
  Pool = "pool",
  PoolTranspose = "pool_transpose",
  Compare = "compare",
  Where = "where",
  Transpose = "transpose",
  Broadcast = "broadcast",
  Reshape = "reshape",
  Flip = "flip",
  Shrink = "shrink",
  Pad = "pad",
  Gather = "gather",
  JitCall = "jit_call",
}
interface PrimitiveParamsImpl extends Record<Primitive, Record<string, any>> {
  [Primitive.Cast]: {
    dtype: DType;
  };
  [Primitive.Bitcast]: {
    dtype: DType;
  };
  [Primitive.Reduce]: {
    op: AluOp;
    axis: number[];
  };
  [Primitive.Conv]: ConvParams;
  [Primitive.Pool]: {
    window: number[];
    strides: number[];
  };
  [Primitive.PoolTranspose]: {
    inShape: number[];
    window: number[];
    strides: number[];
  };
  [Primitive.Compare]: {
    op: CompareOp;
  };
  [Primitive.Transpose]: {
    perm: number[];
  };
  [Primitive.Broadcast]: {
    shape: number[];
    axis: number[];
  };
  [Primitive.RandomBits]: {
    shape: number[];
    mode: "xor" | 0 | 1;
  };
  [Primitive.Reshape]: {
    shape: number[];
  };
  [Primitive.Flip]: {
    axis: number[];
  };
  [Primitive.Shrink]: {
    slice: Pair[];
  };
  [Primitive.Pad]: {
    width: Pair[];
  };
  [Primitive.Gather]: {
    axis: number[];
    outDim: number;
  };
  [Primitive.JitCall]: {
    name: string;
    jaxpr: Jaxpr;
    numConsts: number;
  };
}
/** Type of parameters taken by each primitive. */
type PrimitiveParams<T extends Primitive> = T extends keyof PrimitiveParamsImpl ? PrimitiveParamsImpl[T] : Record<string, never>;
declare enum CompareOp {
  Greater = "greater",
  Less = "less",
  Equal = "equal",
  NotEqual = "not_equal",
  GreaterEqual = "greater_equal",
  LessEqual = "less_equal",
}
/** @inline */
type Axis = number | number[] | null;
/** @inline */
type ReduceOpts = {
  keepdims?: boolean;
};
type MainTrace = {
  level: number;
  traceType: new (main: MainTrace) => Trace;
  globalData: any | null;
};
/**
 * Push an interpreter onto the trace stack. Use this like:
 * `using main = newMain(...);`
 */

type TracerValue = Tracer | number | boolean;
declare abstract class Trace {
  readonly main: MainTrace;
  constructor(main: MainTrace);
  abstract pure(val: TracerValue): Tracer;
  abstract lift(val: Tracer): Tracer;
  abstract processPrimitive<P extends Primitive>(primitive: P, tracers: Tracer[], params: PrimitiveParams<P>): Tracer[];
}
/** Internal representation of an array value. */
interface AbstractValue {
  /** Shape of the array. Must be a static tuple of non-negative dimensions. */
  shape: number[];
  /** Concrete data type of array elements. */
  dtype: DType;
  /**
   * Arrays created from JavaScript numbers (e.g., `np.array(3)`) are created as
   * _weakly typed_ unless a dtype is explicitly specified.
   *
   * Weakly typed values will automatically cast to the data type of other
   * arrays when used as an operand as an expression. This property only affects
   * how they promote in type casting; their memory layout is still determined
   * by the actual `dtype` field.
   *
   * ```ts
   * const x = np.array(3); // weakType = true, dtype = float32
   * const y = np.array([1, 2], { dtype: np.int32 }); // weakType = false, dtype = int32
   * const z = x.add(y); // z has dtype int32 because x is weakly typed
   * ```
   *
   * Weak types are present in JIT programs in their spec (e.g., Jaxpr inputs
   * and outputs can be weakly typed) form. But they're solely a frontend
   * concept. Backends are not aware of weak types.
   */
  weakType: boolean;
}
/**
 * Broadcast shapes and promote types with casting for two avals.
 *
 * This implements the weak type behavior described in `promoteTypes()`, but not
 * implemented in that function as `weakType` is not passed.
 */

declare abstract class Tracer {
  /** @ignore */
  readonly _trace: Trace;
  constructor(trace: Trace);
  abstract get aval(): AbstractValue;
  abstract toString(): string;
  /**
   * Access an array by reference, incrementing the reference count.
   *
   * jax-js handles freeing arrays by using "move" semantics, like in Rust/C++.
   * Whenever you pass an array into a function, that function should consume
   * the array, and it will no longer be usable. For example, if you had:
   *
   * ```
   * const x = np.array([1, 2, 3]);
   * const y = np.add(x, x);
   * ```
   *
   * The second line does not work because the first parameter consumes `x`, and
   * then the second parameter will already have been freed / disposed.
   *
   * To fix this, you can write:
   *
   * ```
   * const y = np.add(x.ref, x);
   * ```
   *
   * Under the hood, every access to `.ref` increments the internal reference
   * count of the array. The reference count starts at 1. When it hits 0, the
   * memory behind the array is freed.
   */
  abstract get ref(): this;
  /**
   * Manually decrement the reference count of the array.
   *
   * Arrays are created with reference count 1. Whenever it is used as argument
   * to a function or other operation, it is disposed (i.e., reference count
   * decreases by 1) automatically. Whenever a `.ref` is created, the reference
   * count increases.
   *
   * You generally don't need to call this function directly since arrays are
   * automatically disposed after being passed into an operation. One common
   * exception is when writing a function and ignoring one of its arguments. In
   * that case, by convention you should dispose of that argument manually.
   *
   * ```
   * function myCustomOperation(a: np.Array, b: np.Array) {
   *   b.dispose(); // Needed to satisfy "move" rules.
   *   return a.add(1);
   * }
   * ```
   */
  abstract dispose(): void;
  /** The shape of the array. */
  get shape(): number[];
  /** The total number of elements in the array. */
  get size(): number;
  /** The dtype of elements stored in the array. */
  get dtype(): DType;
  /**
   * Whether the array is weakly typed.
   *
   * Weakly typed arrays will cast to the dtype of the other operand. See
   * `promoteTypes()` for details.
   */
  get weakType(): boolean;
  /** The number of dimensions of the array. */
  get ndim(): number;
  /** @ignore */
  fullLower(): Tracer;
  neg(): this;
  add(other: this | TracerValue): this;
  mul(other: this | TracerValue): this;
  greater(other: this | TracerValue): this;
  less(other: this | TracerValue): this;
  equal(other: this | TracerValue): this;
  notEqual(other: this | TracerValue): this;
  greaterEqual(other: this | TracerValue): this;
  lessEqual(other: this | TracerValue): this;
  /** Sum of the elements of the array over a given axis, or axes. */
  sum(axis?: Axis, opts?: ReduceOpts): this;
  /** Product of the array elements over a given axis. */
  prod(axis?: Axis, opts?: ReduceOpts): this;
  /** Compute the average of the array elements along the specified axis. */
  mean(axis?: Axis, opts?: ReduceOpts): this;
  /** Permute the dimensions of an array. Defaults to reversing the axis order. */
  transpose(perm?: number[]): this;
  /**
   * Give a new shape to an array without changing its data.
   *
   * One shape dimension can be -1. In this case, the value is inferred from the
   * length of the array and remaining dimensions.
   */
  reshape(shape: number | number[]): this;
  /** Copy the array and cast to a specified dtype. */
  astype(dtype: DType): this;
  /** Subtract an array from this one. */
  sub(other: this | TracerValue): this;
  /** Divide an array by this one. */
  div(other: this | TracerValue): this;
  /** Return specified diagonals. See `numpy.diagonal` for full docs. */
  diagonal(offset?: number, axis1?: number, axis2?: number): this;
  /** Flatten the array without changing its data. */
  flatten(): this;
  /** Flatten the array without changing its data. */
  ravel(): this;
  /**
   * Iterate over the first dimension of this array, returning slices.
   *
   * This can be used to destructure arrays. For example:
   *
   * ```js
   * let x = np.array([[1, 2], [3, 4]]);
   * let [a, b] = x;
   * console.log(a.js()); // [1, 2]
   * console.log(b.js()); // [3, 4]
   * ```
   */
  [Symbol.iterator](): IterableIterator<this>;
  /**
   * Slice an array along one or more axes.
   *
   * This is the equivalent of slicing in Python, e.g. `x[1:3, 2, :, None]`. To
   * mimic this in JavaScript, we would write:
   *
   * ```js
   * x.slice([1, 3], 2, [], null);
   * ```
   *
   * The `slice` method accepts a variable number of arguments, each of which
   * can be a number, an empty array, a single-element array, a two-element
   * array, or `null`. The arguments are interpreted as follows:
   *
   * - A number `n` means to access the `n`-th element along that axis, removing
   *   that axis from the resulting shape.
   * - An empty array `[]` means to keep that axis as-is, like `:` in Python.
   * - A single-element array `[i]` means to start slicing from index `i`
   *   (inclusive) to the end of the axis, like `x[i:]`.
   * - A two-element array `[i, j]` means to slice from index `i` (inclusive)
   *   to index `j` (exclusive), like `x[i:j]`.
   * - `null` means to add a new axis at that position, like `np.newaxis`.
   *
   * Like in Python, negative indices are supported, which count from the end of
   * the axis. For example, `-1` means the last element.
   *
   * Strided slices are not yet implemented, so you cannot write `x[::2]` or
   * similar.
   *
   * Advanced indexing by integer arrays is also supported. This translates to
   * the "gather" primitive, and it allows you to access specific elements of
   * the array by integer indices stored in another array.
   */
  slice(...index: (number | [] | [number] | Pair | null | Tracer)[]): this;
}
declare class ShapedArray implements AbstractValue {
  readonly shape: number[];
  readonly dtype: DType;
  readonly weakType: boolean;
  constructor(shape: number[], dtype: DType, weakType: boolean);
  static fromAval(aval: AbstractValue): ShapedArray;
  get ndim(): number;
  toString(): string;
  equals(other: ShapedArray): boolean;
}
//#endregion
//#region src/frontend/array.d.ts
type ArrayLike = Array | number | boolean;
/** Version of pureArray with fudged types. */

/**
 * An executable operation that will be dispatched to the backend.
 *
 * This holds a reference to all input buffers used in the operation. After the
 * operation is dispatched, the references should be released.
 */
declare class PendingExecute {
  #private;
  readonly backend: Backend;
  readonly kernel: Kernel;
  readonly inputs: Slot[];
  readonly outputs: Slot[];
  prepared: Executable | null;
  submitted: boolean;
  constructor(backend: Backend, kernel: Kernel, inputs: Slot[], outputs: Slot[]);
  updateRc(delta: number): void;
  prepare(): Promise<void>;
  prepareSync(): void;
  submit(): void;
}
/** @inline */
type DTypeAndDevice = {
  dtype?: DType;
  device?: Device;
};
type ArrayConstructorArgs = {
  source: AluExp | Slot;
  st: ShapeTracker;
  dtype: DType;
  weakType: boolean;
  backend: Backend;
  pending?: Iterable<PendingExecute>;
};
/**
 * A multidimensional numeric array with data stored on CPU or GPU.
 *
 * This is the library's core data type. Equivalent to `jnp.Array` from JAX, or
 * `torch.Tensor`.
 *
 * Not to be confused with the JavaScript "Array" constructor. Avoid importing
 * this into your code's namespace if you're already using the JavaScript
 * "Array" type by name.
 */
declare class Array extends Tracer {
  #private;
  id: number;
  /**
   * @ignore
   * Constructs an array from source, shape and backend. Note that if the source
   * is a backend `Slot`, this constructor _takes ownership_ of the slot. It
   * will be freed when the array is disposed.
   */
  constructor(args: ArrayConstructorArgs);
  /** @ignore */
  get aval(): ShapedArray;
  /** Return a simple string representation of the array's dimensions. */
  toString(): string;
  get device(): Device;
  get ref(): this;
  dispose(): void;
  /**
   * Convert this array into a primitive value.
   *
   * This only works for scalars (0-dimensional arrays). It lets you get values
   * "out" of the JAX system. For instance, if `x = np.array(5)`, then you can
   * evaluate `x + 1` and `x ** 2` to get `6` and `25`, respectively.
   *
   * This method is also called for `==` equality.
   */
  [Symbol.toPrimitive](): any;
  /** Realize the array and return it as data. */
  data(): Promise<DataArray>;
  /**
   * Wait for this array to finish evaluation.
   *
   * Operations and data loading in jax-js are lazy, so this function ensures
   * that pending operations are dispatched and fully executed before it
   * returns.
   *
   * If you are mapping from `data()` or `dataSync()`, it will also trigger
   * dispatch of operations as well.
   *
   * **Note:** `jax.blockUntilReady()` is a higher-level API, it calls this
   * asynchronously for multiple arrays.
   */
  blockUntilReady(): Promise<Array>;
  /**
   * Realize the array and return it as data. This is a sync variant and not
   * recommended for performance reasons, as it will block rendering.
   */
  dataSync(): DataArray;
  /**
   * Convert this array into a JavaScript object.
   *
   * This is a blocking operation that will compile all of the shaders and wait
   * for execution to complete, synchronously. No other JavaScript code on the
   * site will be run during shader execution.
   *
   * To avoid blocking, prefer `jsAsync()` when possible.
   */
  js(): any;
  /** Convert this array into a JavaScript object, asynchronously. */
  jsAsync(): Promise<any>;
  /**
   * Copy an element of an array to a numeric scalar and return it.
   *
   * Throws an error if the array does not have a single element. The array must
   * either be rank-0, or all dimensions of the shape are 1.
   */
  item(): number;
  /** @private Internal plumbing method for Array / Tracer ops. */
  static _implRules(): typeof implRules;
  _realizeSource(): number;
}
/** Constructor for creating a new array from data. */
declare function array(values: Array | Float16Array<ArrayBuffer> | Float32Array<ArrayBuffer> | Int32Array<ArrayBuffer> | Uint32Array<ArrayBuffer> | RecursiveArray<number> | RecursiveArray<boolean>, {
  shape,
  dtype,
  device
}?: {
  shape?: number[];
} & DTypeAndDevice): Array;
/** If x is a value, lift it into an array, otherwise leave it be. */

type ImplRule<P extends Primitive> = (tracers: Array[], params: PrimitiveParams<P>) => Array[];
declare const implRules: { [P in Primitive]: ImplRule<P> };
/** Return a new array of given shape and type, filled with zeros. */
declare function zeros(shape: number[], {
  dtype,
  device
}?: DTypeAndDevice): Array;
/** Return a new array of given shape and type, filled with ones. */
declare function ones(shape: number[], {
  dtype,
  device
}?: DTypeAndDevice): Array;
/** Return a new array of given shape and type, filled with `fill_value`. */
declare function full(shape: number[], fillValue: number | boolean | Array, {
  dtype,
  device
}?: DTypeAndDevice): Array;
/**
 * Create an identity matrix.
 *
 * If numCols is not provided, it defaults to numRows, i.e., a square identity
 * matrix with ones on the diagonal.
 */
declare function eye(numRows: number, numCols?: number, {
  dtype,
  device
}?: DTypeAndDevice): Array;
/** Return the identity matrix, with ones on the main diagonal. */
declare function identity$1(n: number, {
  dtype,
  device
}?: DTypeAndDevice): Array;
/**
 * Return evenly spaced values within a given interval.
 *
 * This can be called with a varying number of arguments, just like the range()
 * builtin function in Python.
 *
 * - `arange(stop)` is equivalent to `arange(0, stop, 1)`.
 * - `arange(start, stop)` is equivalent to `arange(start, stop, 1)`.
 * - `arange(start, stop, step)` creates an array starting at `start`, ending
 *   before `stop`, with a step size of `step`.
 *
 * Defaults to an integer data type. This can produce unintended results when
 * using a non-integer step, so prefer linspace() in those cases.
 */
declare function arange(start: number, stop?: number, step?: number, {
  dtype,
  device
}?: DTypeAndDevice): Array;
/**
 * Return evenly spaced numbers over a specified interval.
 *
 * Returns _num_ evenly spaced samples, calculated over the interval
 * [`start`, `stop`]. The endpoint `stop` is included in the result by default,
 * but this is controlled by the `endpoint` parameter.
 *
 * The default data type is Float32. Use arange() for integer steps.
 */
declare function linspace(start: number, stop: number, num?: number, endpoint?: boolean, {
  dtype,
  device
}?: DTypeAndDevice): Array;
declare namespace numpy_d_exports {
  export { Array, ArrayLike, DType, abs, absolute, acos, acosh, add, allclose, arange, arccos, arccosh, arcsinh, arctan, arctan2, arctanh, argmax, argmin, array, asin, asinh, astype, atan, atan2, atanh, bool, broadcastArrays, broadcastShapes, broadcastTo, cbrt, clip, columnStack, concatenate, cos, cosh, deg2rad, degrees, diag, diagonal, divide, dot, dstack, e, equal, eulerGamma, exp, exp2, expm1, eye, flip, fliplr, flipud, float16, float32, full, fullLike, greater, greaterEqual, hstack, hypot, identity$1 as identity, inf, inner, int32, less, lessEqual, linspace, log, log10, log1p, log2, matmul, max, maximum, mean, meshgrid, min, minimum, moveaxis, multiply, nan, ndim, negative, notEqual, ones, onesLike, outer, pad, permuteDims, pi, pow, power, prod, promoteTypes, rad2deg, radians, ravel, reciprocal, repeat, reshape, shape$1 as shape, sign, sin, sinh, size, sqrt, square, stack, std, subtract, sum, tan, tanh, tile, transpose, tri, tril, triu, trueDivide, trunc, uint32, var_, vdot, vecdot, vstack, where, zeros, zerosLike };
}
declare const float32 = DType.Float32;
declare const int32 = DType.Int32;
declare const uint32 = DType.Uint32;
declare const bool = DType.Bool;
declare const float16 = DType.Float16;
/** Euler's constant, `e = 2.7182818284590...` */
declare const e: number;
/** Euler-Mascheroni constant, `γ = 0.5772156649...` */
declare const eulerGamma = 0.5772156649015329;
/** Positive infinity. */
declare const inf: number;
/** Floating-point representation of NaN. */
declare const nan: number;
/** This is Pi, `π = 3.14159265358979...` */
declare const pi: number;
/** @function Element-wise addition, with broadcasting. */
declare const add: (x: ArrayLike, y: ArrayLike) => Array;
/** @function Element-wise multiplication, with broadcasting. */
declare const multiply: (x: ArrayLike, y: ArrayLike) => Array;
/** @function Numerical negative of every element of an array. */
declare const negative: (x: ArrayLike) => Array;
/** @function Calculate element-wise reciprocal of the input. This is `1/x`. */
declare const reciprocal: (x: ArrayLike) => Array;
/** @function Element-wise sine function (takes radians). */
declare const sin: (x: ArrayLike) => Array;
/** @function Element-wise cosine function (takes radians). */
declare const cos: (x: ArrayLike) => Array;
/** @function Element-wise inverse sine function (inverse of sin). */
declare const asin: (x: ArrayLike) => Array;
/** @function Element-wise inverse tangent function (inverse of tan). */
declare const atan: (x: ArrayLike) => Array;
/** @function Calculate the exponential of all elements in the input array. */
declare const exp: (x: ArrayLike) => Array;
/** @function Calculate the natural logarithm of all elements in the input array. */
declare const log: (x: ArrayLike) => Array;
/** @function Calculate the square root of all elements in the input array. */
declare const sqrt: (x: ArrayLike) => Array;
/** @function Return element-wise minimum of the input arrays. */
declare const minimum: (x: ArrayLike, y: ArrayLike) => Array;
/** @function Return element-wise maximum of the input arrays. */
declare const maximum: (x: ArrayLike, y: ArrayLike) => Array;
/** @function Compare two arrays element-wise. */
declare const greater: (x: ArrayLike, y: ArrayLike) => Array;
/** @function Compare two arrays element-wise. */
declare const less: (x: ArrayLike, y: ArrayLike) => Array;
/** @function Compare two arrays element-wise. */
declare const equal: (x: ArrayLike, y: ArrayLike) => Array;
/** @function Compare two arrays element-wise. */
declare const notEqual: (x: ArrayLike, y: ArrayLike) => Array;
/** @function Compare two arrays element-wise. */
declare const greaterEqual: (x: ArrayLike, y: ArrayLike) => Array;
/** @function Compare two arrays element-wise. */
declare const lessEqual: (x: ArrayLike, y: ArrayLike) => Array;
/** @function Element-wise ternary operator, evaluates to `x` if cond else `y`. */
declare const where: (cond: ArrayLike, x: ArrayLike, y: ArrayLike) => Array;
/**
 * @function
 * Permute the dimensions of an array. Defaults to reversing the axis order.
 */
declare const transpose: (x: ArrayLike, perm?: number[]) => Array;
/**
 * @function
 * Give a new shape to an array without changing its data.
 *
 * One shape dimension can be -1. In this case, the value is inferred from the
 * length of the array and remaining dimensions.
 */
declare const reshape: (x: ArrayLike, shape: number[]) => Array;
/**
 * @function
 * Move axes of an array to new positions. Other axes retain original order.
 */
declare const moveaxis: (x: ArrayLike, src: number, dst: number) => Array;
/**
 * @function
 * Add padding (zeros) to an array.
 *
 * The `width` argument is either an integer or pair of integers, in which case
 * all axes are padded with the same width. Or if it is an array of pairs, each
 * pair specifies the padding for its corresponding axis.
 */
declare const pad: (x: ArrayLike, width: number | [number, number] | [number, number][]) => Array;
/**
 * @function
 * Return the number of dimensions of an array. Does not consume array reference.
 */
declare const ndim: (x: ArrayLike) => number;
/** @function Return the shape of an array. Does not consume array reference. */
declare const shape$1: (x: ArrayLike) => number[];
/**
 * @function
 * Return an array of zeros with the same shape and type as a given array.
 */
declare const zerosLike: (a: ArrayLike, dtype?: DType) => Array;
/**
 * @function
 * Return an array of ones with the same shape and type as a given array.
 */
declare const onesLike: (a: ArrayLike, dtype?: DType) => Array;
/**
 * @function
 * Return a full array with the same shape and type as a given array.
 */
declare const fullLike: (a: ArrayLike, fillValue: number | boolean | Array, dtype?: DType) => Array;
/**
 * Return the number of elements in an array, optionally along an axis.
 * Does not consume array reference.
 */
declare function size(a: ArrayLike, axis?: number): number;
/** Convert an array to a specified dtype. */
declare function astype(a: ArrayLike, dtype: DType): Array;
/** Sum of the elements of the array over a given axis, or axes. */
declare function sum(a: ArrayLike, axis?: Axis, opts?: ReduceOpts): Array;
/** Product of the array elements over a given axis. */
declare function prod(a: ArrayLike, axis?: Axis, opts?: ReduceOpts): Array;
/** Return the minimum of array elements along a given axis. */
declare function min(a: ArrayLike, axis?: Axis, opts?: ReduceOpts): Array;
/** Return the maximum of array elements along a given axis. */
declare function max(a: ArrayLike, axis?: Axis, opts?: ReduceOpts): Array;
/** Compute the average of the array elements along the specified axis. */
declare function mean(a: ArrayLike, axis?: Axis, opts?: ReduceOpts): Array;
/**
 * Returns the indices of the minimum values along an axis.
 *
 * By default, index is into the flatted array, otherwise it is along the
 * specified axis.
 */
declare function argmin(a: ArrayLike, axis?: number, opts?: ReduceOpts): Array;
/**
 * Returns the indices of the maximum values along an axis.
 *
 * By default, index is into the flatted array, otherwise it is along the
 * specified axis.
 */
declare function argmax(a: ArrayLike, axis?: number, opts?: ReduceOpts): Array;
/** Reverse the elements in an array along the given axes. */
declare function flip(x: ArrayLike, axis?: Axis): Array;
/**
 * Join a sequence of arrays along an existing axis.
 *
 * The arrays must have the same shape, except in the dimension corresponding to
 * `axis` (the first, by default).
 *
 * No scalars can be passed to this function, as the axis is then ambiguous.
 */
declare function concatenate(xs: Array[], axis?: number): Array;
/**
 * Join a sequence of arrays along a new axis.
 *
 * The `axis` parameter specifies the index of the new axis in the dimensions of
 * the result. For example, if `axis=0` it will be the first dimension and if
 * `axis=-1` it will be the last dimension.
 *
 * All shapes must have the same shape.
 */
declare function stack(xs: ArrayLike[], axis?: number): Array;
/**
 * Horizontally stack arrays. Inputs are promoted to rank at least 1, then
 * concatenated along axis 1 (if rank-2 or higher) or 0 (if rank-1).
 */
declare function hstack(xs: ArrayLike[]): Array;
/**
 * Vertically stack arrays. Inputs are promoted to rank at least 2, then
 * concatenated along axis 0.
 */
declare function vstack(xs: ArrayLike[]): Array;
/**
 * Stack arrays depth-wise. Inputs are promoted to rank at least 3, then
 * concatenated along axis 2.
 */
declare function dstack(xs: ArrayLike[]): Array;
/**
 * Stack arrays column-wise. Inputs are promoted to rank at least 2, then
 * concatenated along axis 1.
 */
declare function columnStack(xs: ArrayLike[]): Array;
/** Flip an array vertically (axis=0). */
declare function flipud(x: ArrayLike): Array;
/** Flip an array horizontally (axis=1). */
declare function fliplr(x: ArrayLike): Array;
/** @function Alternative name for `numpy.transpose()`. */
declare const permuteDims: (x: ArrayLike, perm?: number[]) => Array;
/** Return a 1-D flattened array containing the elements of the input. */
declare function ravel(a: ArrayLike): Array;
/**
 * Repeat each element of an array after themselves.
 *
 * If no axis is provided, use the flattened input array, and return a flat
 * output array.
 */
declare function repeat(a: ArrayLike, repeats: number, axis?: number): Array;
/**
 * Construct an array by repeating A the number of times given by reps.
 *
 * If `A` is an array of shape `(d1, d2, ..., dn)` and `reps` is a sequence of
 * integers, the resulting array will have a shape of `(reps[0] * d1,
 * reps[1] * d2, ..., reps[n] * dn)`, with `A` tiled along each dimension.
 */
declare function tile(a: ArrayLike, reps: number | number[]): Array;
/**
 * Broadcast an array to a shape, with NumPy-style broadcasing rules.
 *
 * In other words, this lets you append axes to the left, and/or expand
 * dimensions where the shape is 1.
 */
declare function broadcastTo(a: ArrayLike, shape: number[]): Array;
/** Broadcast input shapes to a common output shape. */
declare function broadcastShapes(...shapes: number[][]): number[];
/** Broadcast arrays to a common shape. */
declare function broadcastArrays(...arrays: ArrayLike[]): Array[];
/**
 * Return specified diagonals.
 *
 * If a is 2D, return the diagonal of the array with the given offset. If a is
 * 3D or higher, compute diagonals along the two given axes (default: 0, 1).
 *
 * This returns a view over the existing array. The shape of the resulting array
 * is determined by removing the two axes along which the diagonal is taken,
 * then appending a new axis to the right with holding the diagonals.
 */
declare function diagonal(a: ArrayLike, offset?: number, axis1?: number, axis2?: number): Array;
/**
 * Extract a diagonal or construct a diagonal array.
 *
 * If v is a 2D array, return the k-th diagonal of v (as a view). If v is a 1D
 * array, return a 2D array with v on the k-th diagonal.
 */
declare function diag(v: ArrayLike, k?: number): Array;
/** Return if two arrays are element-wise equal within a tolerance. */
declare function allclose(actual: Parameters<typeof array>[0], expected: Parameters<typeof array>[0], options?: {
  rtol?: number;
  atol?: number;
}): boolean;
/** Matrix product of two arrays. */
declare function matmul(x: ArrayLike, y: ArrayLike): Array;
/** Dot product of two arrays. */
declare function dot(x: ArrayLike, y: ArrayLike): Array;
/**
 * Compute the inner product of two arrays.
 *
 * Unlike `jax.numpy.matmul()` or `jax.numpy.dot()`, this always performs a
 * contraction on the last axis.
 *
 * Returned array has shape `[...x.shape[:-1], ...y.shape[:-1]]`.
 */
declare function inner(x: ArrayLike, y: ArrayLike): Array;
/**
 * Compute the outer product of two arrays.
 *
 * If the input arrays are not 1D, they will be flattened. Returned array will
 * be of shape `[x.size, y.size]`.
 */
declare function outer(x: ArrayLike, y: ArrayLike): Array;
/** Vector dot product of two arrays along a given axis. */
declare function vecdot(x: ArrayLike, y: ArrayLike, {
  axis
}?: {
  axis?: number;
}): Array;
/**
 * Return the dot product of two vectors.
 *
 * Like vecdot() but flattens the arguments first into vectors.
 */
declare function vdot(x: ArrayLike, y: ArrayLike): Array;
/**
 * Return a tuple of coordinate matrices from coordinate vectors.
 *
 * Make N-D coordinate arrays for vectorized evaluations of N-D scalar/vector
 * fields over N-D grids, given one-dimensional coordinate arrays x1, x2,…, xn.
 */
declare function meshgrid(xs: Array[], {
  indexing
}?: {
  indexing?: "xy" | "ij";
}): Array[];
/**
 * Return an array with ones on and below the diagonal and zeros elsewhere.
 *
 * If `k` is provided, it specifies the sub-diagonal on and below which the
 * array is filled with ones. `k=0` is the main diagonal, `k<0` is below it, and
 * `k>0` is above it.
 */
declare function tri(n: number, m?: number, k?: number, {
  dtype,
  device
}?: DTypeAndDevice): Array;
/** Return the lower triangle of an array. Must be of dimension >= 2. */
declare function tril(a: ArrayLike, k?: number): Array;
/** Return the upper triangle of an array. Must be of dimension >= 2. */
declare function triu(a: ArrayLike, k?: number): Array;
/**
 * Clip (limit) the values in an array.
 *
 * Given an interval, values outside the interval are clipped to the interval
 * edges. For example, if an interval of [0, 1] is specified, values smaller
 * than 0 become 0, and values larger than 1 become 1.
 *
 * If either bound is undefined, it is ignored.
 */
declare function clip(a: ArrayLike, min?: ArrayLike, max?: ArrayLike): Array;
/**
 * Calculate the absolute value element-wise.
 *
 * This is the same function as `jax.numpy.abs()`.
 */
declare function absolute(x: ArrayLike): Array;
/** @function Alias of `jax.numpy.absolute()`. */
declare const abs: typeof absolute;
/** Return an element-wise indication of sign of the input. */
declare function sign(x: ArrayLike): Array;
/** Calculate element-wise square of the input array. */
declare function square(x: ArrayLike): Array;
/** Element-wise tangent function (takes radians). */
declare function tan(x: ArrayLike): Array;
/** Element-wise inverse cosine function (inverse of cos). */
declare function acos(x: ArrayLike): Array;
/**
 * @function
 * Return element-wise hypotenuse for the given legs of a right triangle.
 *
 * In the original NumPy/JAX implementation, this function is more numerically
 * stable than sqrt(x1**2 + x2**2). We don't currently implement those stability
 * improvements.
 */
declare const hypot: OwnedFunction<(x1: ArrayLike, x2: ArrayLike) => Array>;
/**
 * @function
 * Element-wise arc tangent of y/x with correct quadrant.
 *
 * Returns the angle in radians between the positive x-axis and the point (x, y).
 * The result is in the range [-π, π].
 *
 * Uses numerically stable formulas:
 * - When x >= 0: atan2(y, x) = 2 * atan(y / (sqrt(x^2 + y^2) + x))
 * - When x < 0:  atan2(y, x) = 2 * atan((sqrt(x^2 + y^2) - x) / y)
 *
 * The output is ill-defined when both x and y are zero.
 */
declare const atan2: OwnedFunction<(y: ArrayLike, x: ArrayLike) => Array>;
/** @function Alias of `jax.numpy.acos()`. */
declare const arccos: typeof acos;
/** @function Alias of `jax.numpy.atan()`. */
declare const arctan: (x: ArrayLike) => Array;
/** @function Alias of `jax.numpy.atan2()`. */
declare const arctan2: OwnedFunction<(y: ArrayLike, x: ArrayLike) => Array>;
/** Element-wise subtraction, with broadcasting. */
declare function subtract(x: ArrayLike, y: ArrayLike): Array;
/** Calculates the floating-point division of x by y element-wise. */
declare function trueDivide(x: ArrayLike, y: ArrayLike): Array;
/** @function Alias of `jax.numpy.trueDivide()`. */
declare const divide: typeof trueDivide;
/** Round input to the nearest integer towards zero. */
declare function trunc(x: ArrayLike): Array;
/** Calculate `2**p` for all p in the input array. */
declare function exp2(p: ArrayLike): Array;
/** Return the base-2 logarithm of x, element-wise. */
declare function log2(x: ArrayLike): Array;
/** Return the base-10 logarithm of x, element-wise. */
declare function log10(x: ArrayLike): Array;
/** Calculate `exp(x) - 1` element-wise. */
declare function expm1(x: ArrayLike): Array;
/** Calculate the natural logarithm of `1 + x` element-wise. */
declare function log1p(x: ArrayLike): Array;
/** Convert angles from degrees to radians. */
declare function deg2rad(x: ArrayLike): Array;
/** @function Alias of `jax.numpy.deg2rad()`. */
declare const radians: typeof deg2rad;
/** Convert angles from radians to degrees. */
declare function rad2deg(x: ArrayLike): Array;
/** @function Alias of `jax.numpy.rad2deg()`. */
declare const degrees: typeof rad2deg;
/**
 * @function
 * Computes first array raised to power of second array, element-wise.
 */
declare const power: OwnedFunction<(x1: ArrayLike, x2: ArrayLike) => Array>;
/** @function Alias of `jax.numpy.power()`. */
declare const pow: OwnedFunction<(x1: ArrayLike, x2: ArrayLike) => Array>;
/** @function Calculate the element-wise cube root of the input array. */
declare const cbrt: OwnedFunction<(x: ArrayLike) => Array>;
/**
 * @function
 * Calculate element-wise hyperbolic sine of input.
 *
 * `sinh(x) = (exp(x) - exp(-x)) / 2`
 */
declare const sinh: OwnedFunction<(x: ArrayLike) => Array>;
/**
 * @function
 * Calculate element-wise hyperbolic cosine of input.
 *
 * `cosh(x) = (exp(x) + exp(-x)) / 2`
 */
declare const cosh: OwnedFunction<(x: ArrayLike) => Array>;
/**
 * @function
 * Calculate element-wise hyperbolic tangent of input.
 *
 * `tanh(x) = sinh(x)/cosh(x) = (exp(x) - exp(-x)) / (exp(x) + exp(-x))`
 */
declare const tanh: OwnedFunction<(x: ArrayLike) => Array>;
/**
 * @function
 * Calculate element-wise inverse hyperbolic sine of input.
 *
 * `arcsinh(x) = ln(x + sqrt(x^2 + 1))`
 */
declare const arcsinh: OwnedFunction<(x: ArrayLike) => Array>;
/**
 * @function
 * Calculate element-wise inverse hyperbolic cosine of input.
 *
 * `arccosh(x) = ln(x + sqrt(x^2 - 1))`
 */
declare const arccosh: OwnedFunction<(x: ArrayLike) => Array>;
/**
 * @function
 * Calculate element-wise inverse hyperbolic tangent of input.
 *
 * `arctanh(x) = 0.5 * ln((1 + x) / (1 - x))`
 */
declare const arctanh: OwnedFunction<(x: ArrayLike) => Array>;
/** @function Alias of `jax.numpy.arcsinh()`. */
declare const asinh: OwnedFunction<(x: ArrayLike) => Array>;
/** @function Alias of `jax.numpy.arccosh()`. */
declare const acosh: OwnedFunction<(x: ArrayLike) => Array>;
/** @function Alias of `jax.numpy.arctanh()`. */
declare const atanh: OwnedFunction<(x: ArrayLike) => Array>;
/**
 * Compute the variance of an array.
 *
 * The variance is computed for the flattened array by default, otherwise over
 * the specified axis.
 *
 * If `correction` is provided, the divisor in calculation is `N - correction`,
 * where `N` represents the number of elements (e.g., for Bessel's correction).
 */
declare function var_(x: ArrayLike, axis?: Axis, opts?: {
  mean?: ArrayLike;
  correction?: number;
} & ReduceOpts): Array;
/**
 * Compute the standard deviation of an array.
 *
 * The standard deviation is computed for the flattened array by default,
 * otherwise over the specified axis.
 *
 * If `correction` is provided, the divisor in calculation is `N - correction`,
 * where `N` represents the number of elements (e.g., for Bessel's correction).
 */
declare function std(x: ArrayLike, axis?: Axis, opts?: {
  mean?: ArrayLike;
  correction?: number;
} & ReduceOpts): Array;
//#endregion
//#region src/frontend/jaxpr.d.ts
/**
 * Function callback with an associated dispose() method.
 *
 * The dispose() method should be called to clean up any tracer resources needed
 * by the function after the last time it is called.
 */
type OwnedFunction<F extends Function> = F & {
  dispose: () => void;
};
/** Variable in a Jaxpr expression. */
declare class Var {
  #private;
  readonly id: number;
  readonly aval: ShapedArray;
  constructor(aval: ShapedArray);
  toString(): string;
}
/** Literal in a Jaxpr expression. Currently, only scalars are supported. */
declare class Lit {
  readonly value: number;
  readonly aval: ShapedArray;
  get dtype(): DType;
  constructor(aval: AbstractValue, value: number);
}
type Atom = Var | Lit;
declare class VarPrinter {
  #private;
  names: Map<Var, string>;
  name(v: Var): string;
  nameType(v: Var): string;
}
/** A single statement / binding in a Jaxpr, in ANF form. */
declare class JaxprEqn {
  readonly primitive: Primitive;
  readonly inputs: Atom[];
  readonly params: Record<string, any>;
  readonly outBinders: Var[];
  constructor(primitive: Primitive, inputs: Atom[], params: Record<string, any>, outBinders: Var[]);
  pprint(usedVars?: Set<Var>, vp?: VarPrinter): PPrint;
  toString(): string;
}
/** Typed intermediate representation for traced computations. */
declare class Jaxpr implements FpHashable {
  #private;
  readonly inBinders: Var[];
  readonly eqns: JaxprEqn[];
  readonly outs: Atom[];
  constructor(inBinders: Var[], eqns: JaxprEqn[], outs: Atom[]);
  pprint(): PPrint;
  toString(): string;
  /**
   * Gets a hash of this Jaxpr.
   *
   * Var identity is not considered in the hash, so two Jaxprs with the same
   * order of assignments and operators but different variable IDs will resolve
   * to the same hash (and toString representation).
   */
  getHash(): bigint;
  hash(state: FpHash): void;
  /**
   * Produce a simplified Jaxpr with basic optimizations applied.
   *  - Trim away unused variables.
   *  - Fold away *1, *0, or +0 operations against literals.
   *  - Remove no-op movement operations.
   */
  simplify(): Jaxpr;
  /** Flattens nested JitCall in a Jaxpr. Useful for handling jit-of-jit. */
  flatten(): Jaxpr;
}
/** @inline */
type JitOpts = {
  staticArgnums?: number[];
  device?: Device;
};
declare namespace lax_d_exports {
  export { PaddingType, conv, convGeneralDilated, convWithGeneralPadding, reduceWindow };
}
type PaddingType = "VALID" | "SAME" | "SAME_LOWER" | [number, number][];
/**
 * General n-dimensional convolution operator, with optional dilation.
 *
 * The semantics of this operation mimic the `jax.lax.conv_general_dilated`
 * function in JAX, which wraps XLA's general convolution operator.
 *
 * Grouped convolutions are not supported right now.
 */
declare function convGeneralDilated(lhs: Array, rhs: Array, windowStrides: number[], padding: PaddingType, {
  lhsDilation,
  rhsDilation
}?: {
  lhsDilation?: number[];
  rhsDilation?: number[];
}): Array;
/** Convenience wrapper around `convGeneralDilated`. */
declare function convWithGeneralPadding(lhs: Array, rhs: Array, windowStrides: number[], padding: PaddingType, lhsDilation?: number[], rhsDilation?: number[]): Array;
/** Convenience wrapper around `convGeneralDilated`. */
declare function conv(lhs: Array, rhs: Array, windowStrides: number[], padding: PaddingType): Array;
/** Reduce a computation over padded windows. */
declare function reduceWindow(operand: Array, computation: (x: Array) => Array, windowDimensions: number[], windowStrides?: number[]): Array;
declare namespace nn_d_exports {
  export { celu, elu, gelu, glu, identity, leakyRelu, logSigmoid, logSoftmax, logmeanexp, logsumexp, mish, oneHot, relu, relu6, sigmoid, silu, softSign, softmax, softplus, squareplus, standardize, swish };
}
/**
 * Rectified Linear Unit (ReLU) activation function:
 * `relu(x) = max(x, 0)`.
 */
declare function relu(x: ArrayLike): Array;
/**
 * Rectified Linear Unit 6 (ReLU6) activation function:
 * `relu6(x) = min(max(x, 0), 6)`.
 */
declare function relu6(x: ArrayLike): Array;
/**
 * Sigmoid activation function, computed element-wise:
 * `sigmoid(x) = 1 / (1 + exp(-x))`.
 *
 * Reference: https://en.wikipedia.org/wiki/Sigmoid_function
 */
declare function sigmoid(x: ArrayLike): Array;
/**
 * Softplus activation function:
 * `softplus(x) = log(1 + exp(x))`.
 *
 * Reference: https://en.wikipedia.org/wiki/Softplus
 */
declare function softplus(x: ArrayLike): Array;
/**
 * Soft-sign activation function, computed element-wise:
 * `softsign(x) = x / (|x| + 1)`.
 */
declare function softSign(x: ArrayLike): Array;
/**
 * @function
 * Sigmoid-weighted Linear Unit (SiLU) activation function, also known as
 * Swish, computed element-wise:
 * `silu(x) = x * sigmoid(x) = x / (1 + exp(-x))`.
 *
 * `swish()` and `silu()` are both aliases for the same function.
 *
 * Reference: https://en.wikipedia.org/wiki/Swish_function
 */
declare const silu: OwnedFunction<(x: ArrayLike) => Array>;
/**
 * @function
 * Sigmoid-weighted Linear Unit (SiLU) activation function, also known as
 * Swish, computed element-wise:
 * `silu(x) = x * sigmoid(x) = x / (1 + exp(-x))`.
 *
 * `swish()` and `silu()` are both aliases for the same function.
 *
 * Reference: https://en.wikipedia.org/wiki/Swish_function
 */
declare const swish: OwnedFunction<(x: ArrayLike) => Array>;
/**
 * Log-sigmoid activation function, computed element-wise:
 * `log_sigmoid(x) = log(sigmoid(x)) = -log(1 + exp(-x))`.
 */
declare function logSigmoid(x: ArrayLike): Array;
/**
 * @function
 * Identity activation function. Returns the argument unmodified.
 */
declare const identity: (x: ArrayLike) => Array;
/** Leaky rectified linear (ReLU) activation function */
declare function leakyRelu(x: ArrayLike, negativeSlope?: ArrayLike): Array;
/**
 * Exponential linear unit activation function.
 *
 * Computes the element-wise function:
 * `elu(x) = x > 0 ? x : alpha * (exp(x) - 1)`
 */
declare function elu(x: ArrayLike, alpha?: ArrayLike): Array;
/**
 * Continuously-differentiable exponential linear unit activation function.
 *
 * Computes the element-wise function:
 * `celu(x) = x > 0 ? x : alpha * (exp(x/alpha) - 1)`
 */
declare function celu(x: ArrayLike, alpha?: ArrayLike): Array;
/**
 * @function
 * Gaussion error linear unit (GELU) activation function.
 *
 * This is computed element-wise. Currently jax-js does not support the erf() or
 * gelu() functions exactly as primitives, so an approximation is used:
 * `gelu(x) ~= x * 0.5 * (1 + tanh(sqrt(2/pi) * (x + 0.044715 * x^3)))`.
 *
 * Reference: https://ml-explore.github.io/mlx/build/html/python/nn/_autosummary_functions/mlx.nn.gelu_approx.html
 *
 * This will be improved in the future.
 */
declare const gelu: OwnedFunction<(x: ArrayLike) => Array>;
/**
 * Gated linear unit (GLU) activation function.
 *
 * Splits the `axis` dimension of the input into two halves, a and b, then
 * computes `a * sigmoid(b)`.
 */
declare function glu(x: ArrayLike, axis?: number): Array;
/**
 * Squareplus activation function.
 *
 * Computes the element-wise function:
 * `squareplus(x) = 0.5 * (x + sqrt(x^2 + b))`
 */
declare function squareplus(x: ArrayLike, b?: ArrayLike): Array;
/**
 * Mish activation function.
 *
 * Computes the element-wise function:
 * `mish(x) = x * tanh(softplus(x))`
 */
declare function mish(x: ArrayLike): Array;
/**
 * Softmax function. Computes the function which rescales elements to the range
 * [0, 1] such that the elements along `axis` sum to 1.
 *
 * If `axis` is not specified, it defaults to the last axis.
 *
 * Reference: https://en.wikipedia.org/wiki/Softmax_function
 */
declare function softmax(x: ArrayLike, axis?: Axis): Array;
/**
 * Log-Softmax function.
 *
 * Computes the logarithm of the `softmax` function, which rescales elements to
 * the range [-infinity, 0).
 *
 * If `axis` is not specified, it defaults to the last axis.
 */
declare function logSoftmax(x: ArrayLike, axis?: Axis): Array;
/**
 * Log-sum-exp reduction. Also a multivariate version of `softplus`.
 *
 * If no axis is specified, the reduction is performed over all elements. This
 * convention differs from `jax.nn.logSoftmax()`.
 *
 * Reference: https://en.wikipedia.org/wiki/LogSumExp
 */
declare function logsumexp(x: ArrayLike, axis?: Axis): Array;
/** Log-mean-exp reduction, like `jax.nn.logsumexp()` but subtracts `log(n)`. */
declare function logmeanexp(x: ArrayLike, axis?: Axis): Array;
/**
 * Standardizes input to zero mean and unit variance.
 *
 * By default, this is computed over the last axis. You can pass in a different
 * axis, or `null` to standardize over all elements.
 *
 * Epsilon is added to denominator, it defaults to `1e-5` for stability.
 */
declare function standardize(x: ArrayLike, axis?: Axis, opts?: {
  mean?: ArrayLike;
  variance?: ArrayLike;
  epsilon?: ArrayLike;
}): Array;
/**
 * One-hot encodes the given indices.
 *
 * Each index in the integer input `x` is encoded as a vector of zeros of length
 * `numClasses`, with a 1 at the index position specified by its value.
 *
 * ```js
 * import { nn, numpy as np } from '@jax-js/jax';
 *
 * nn.oneHot(np.array([1, 1, 2], { dtype: np.int32 }), 3);
 * // Output:
 * // [[0, 1, 0],
 * //  [0, 1, 0],
 * //  [0, 0, 1]]
 * ```
 */
declare function oneHot(x: Array, numClasses: number): Array;
declare namespace random_d_exports {
  export { bernoulli, bits, exponential, key, normal, split, uniform };
}
/** Create a pseudo-random number generator (PRNG) key from 32-bit integer seed. */
declare function key(seed: number): Array;
/** Splits a PRNG key into `num` new keys by adding a leading axis. */
declare function split(key: Array, num?: number | number[]): Array;
/** Sample uniform bits in the form of unsigned integers. */
declare function bits(key: Array, shape?: number[]): Array;
/**
 * @function
 * Sample uniform random values in [minval, maxval) with given shape.
 */
declare const uniform: OwnedFunction<(key: ArrayLike, shape?: number[] | undefined, args_2?: {
  minval?: number | undefined;
  maxval?: number | undefined;
} | undefined) => Array>;
/**
 * Sample Bernoulli random variables with given mean (0,1 categorical).
 *
 * Returns a random Boolean array with the specified shape. `p` can be an array
 * and must be broadcastable to `shape`.
 */
declare function bernoulli(key: Array, p?: ArrayLike, shape?: number[]): Array;
/**
 * @function
 * Sample exponential random values according to `p(x) = exp(-x)`.
 */
declare const exponential: OwnedFunction<(key: ArrayLike, shape?: number[] | undefined) => Array>;
/**
 * @function
 * Sample random values according to `p(x) = 1/sqrt(2pi) * exp(-x^2/2)`.
 *
 * Unlike JAX, this uses the Box-Muller transform. JAX uses the erf_inv primitive instead and
 * directly inverts the CDF, but we don't have support for that yet. Outputs will not be
 * bitwise identical to JAX.
 */
declare const normal: OwnedFunction<(key: ArrayLike, shape?: number[] | undefined) => Array>;
//#endregion
//#region src/index.d.ts
/**
 * @function
 * Compute the forward-mode Jacobian-vector product for a function.
 */
declare const jvp: <F extends (...args: any[]) => JsTree<Array>>(f: F, primals: MapJsTree<Parameters<F>, Array, ArrayLike>, tangents: MapJsTree<Parameters<F>, Array, ArrayLike>) => [ReturnType<F>, ReturnType<F>];
/**
 * @function
 * Vectorize an operation on a batched axis for one or more inputs.
 */
declare const vmap: <F extends (...args: any[]) => JsTree<Array>>(f: F, inAxes?: number | MapJsTree<Parameters<F>, ArrayLike, number | null>) => (...args: MapJsTree<Parameters<F>, Array, ArrayLike>) => ReturnType<F>;
/**
 * @function
 * Compute the Jacobian evaluated column-by-column by forward-mode AD.
 */
declare const jacfwd: <F extends (x: Array) => Array>(f: F) => (...args: MapJsTree<Parameters<F>, Array, ArrayLike>) => ReturnType<F>;
/**
 * @function
 * Construct a Jaxpr by dynamically tracing a function with example inputs.
 */
declare const makeJaxpr: <F extends (...args: any[]) => JsTree<Array>>(f: F) => (...args: Parameters<F>) => {
  jaxpr: Jaxpr;
  consts: Array[];
  treedef: JsTreeDef;
};
/**
 * @function
 * Mark a function for automatic JIT compilation, with operator fusion.
 *
 * The function will be compiled the first time it is called with a set of
 * argument shapes.
 *
 * You can call `.dispose()` on the returned, JIT-compiled function after all
 * calls to free memory associated with array constants.
 *
 * **Options:**
 * - `staticArgnums`: An array of argument indices to treat as static
 *   (compile-time constant). These arguments must be hashable, won't be traced,
 *   and different values will trigger recompilation.
 * - `device`: The device to place the computation on. If not specified, the
 *   computation will be placed on the default device.
 */
declare const jit: <F extends (...args: any[]) => JsTree<Array>>(f: F, opts?: JitOpts) => OwnedFunction<(...args: MapJsTree<Parameters<F>, Array, ArrayLike>) => ReturnType<F>>;
/**
 * @function
 * Produce a local linear approximation to a function at a point using jvp() and
 * partial evaluation.
 */
declare const linearize: <F extends (...args: any[]) => JsTree<Array>>(f: F, ...primals: MapJsTree<Parameters<F>, Array, ArrayLike>) => [ReturnType<F>, (...tangents: MapJsTree<Parameters<F>, Array, ArrayLike>) => ReturnType<F>];
/**
 * @function
 * Calculate the reverse-mode vector-Jacobian product for a function.
 */
declare const vjp: <F extends (...args: any[]) => JsTree<Array>>(f: F, ...primals: MapJsTree<Parameters<F>, Array, ArrayLike>) => [ReturnType<F>, (cotangents: MapJsTree<ReturnType<F>, Array, ArrayLike>) => MapJsTree<Parameters<F>, ArrayLike, Array>];
/**
 * @function
 * Compute the gradient of a scalar-valued function `f` with respect to its
 * first argument.
 */
declare const grad: <F extends (...args: any[]) => JsTree<Array>>(f: F) => (...primals: MapJsTree<Parameters<F>, Array, ArrayLike>) => MapJsTree<Parameters<F>[0], ArrayLike, Array>;
/**
 * @function
 * Create a function that evaluates both `f` and the gradient of `f`.
 */
declare const valueAndGrad: <F extends (...args: any[]) => JsTree<Array>>(f: F) => (...primals: MapJsTree<Parameters<F>, Array, ArrayLike>) => [ReturnType<F>, MapJsTree<Parameters<F>[0], ArrayLike, Array>];
/**
 * @function
 * Compute the Jacobian evaluated row-by-row by reverse-mode AD.
 */
declare const jacrev: typeof jacfwd;
/**
 * @function
 * Compute the Jacobian with reverse-mode AD. Alias for `jacrev()`.
 */
declare const jacobian: <F extends (x: Array) => Array>(f: F) => (...args: MapJsTree<Parameters<F>, Array, ArrayLike>) => ReturnType<F>;
/**
 * Wait until all `Array` leaves are ready by calling `Array.blockUntilReady()`.
 *
 * This can be used to wait for the results of an intermediate computation to
 * finish. It's recommended to call this regularly in an iterative computation
 * to avoid queueing up too many pending operations.
 *
 * Does not consume reference to the arrays.
 */
declare function blockUntilReady<T extends JsTree<any>>(x: T): Promise<T>;
//#endregion
export { Array, DType, type Device, Jaxpr, type JsTree, type JsTreeDef, type OwnedFunction, blockUntilReady, defaultDevice, devices, grad, init, jacfwd, jacobian, jacrev, jit, jvp, lax_d_exports as lax, linearize, makeJaxpr, nn_d_exports as nn, numpy_d_exports as numpy, random_d_exports as random, setDebug, tree_d_exports as tree, valueAndGrad, vjp, vmap };