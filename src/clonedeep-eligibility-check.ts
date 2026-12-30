export interface VerifyData<T> {
	isEligible: boolean;
	typeName: string;
	value: T;
}

export type CloneableType = keyof typeof CloneableMap;

type ICloneableTags = { [ K in CloneableType ]: null };

export interface CloneableTags extends ICloneableTags {}

export const CloneableMap = {
	AggregateError: null,
	Arguments: null,
	Array: null,
	ArrayBuffer: null,
	BigInt64Array: null,
	BigUint64Array: null,
	Boolean: null,
	DataView: null,
	Date: null,
	Error: null,
	EvalError: null,
	Float32Array: null,
	Float64Array: null,
	Function: null,
	GeneratorFunction: null,
	Int16Array: null,
	Int32Array: null,
	Int8Array: null,
	Map: null,
	Number: null,
	Object: null,
	Promise: null,
	RangeError: null,
	ReferenceError: null,
	RegExp: null,
	Set: null,
	SharedArrayBuffer: null,
	String: null,
	Symbol: null,
	SyntaxError: null,
	TypeError: null,
	Uint16Array: null,
	Uint32Array: null,
	Uint8Array: null,
	Uint8ClampedArray: null,
	URIError: null,
	WeakMap: null,
	WeakSet: null
};

export const CLONEABLE_TAGS: Readonly<CloneableTags> = Object.freeze( CloneableMap as CloneableTags );

const hasOwn = Object.prototype.hasOwnProperty;

export function getTypeName( value: unknown ): string {
	if ( value === null || value === undefined ) {
		return `${ value }`;
	}
	const ctor = ( value as { constructor?: { name?: string } } ).constructor;
	return ctor !== undefined && typeof ctor.name === 'string' && ctor.name.length > 0
		? ctor.name
		: Object.getPrototypeOf( value ) === null
			? 'Object'
			: 'Unknown';
}

export function isEligibleType( value: unknown ): boolean {
	return value === null || value === undefined || hasOwn.call( CLONEABLE_TAGS, getTypeName( value ) );
}

export default function verify<T>( value: T ): VerifyData<T> {
	return {
		isEligible: isEligibleType( value ),
		typeName: getTypeName( value ),
		value
	};
}

