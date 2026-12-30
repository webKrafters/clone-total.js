import { isEligibleType } from './clonedeep-eligibility-check';

export type Customizer = <T = unknown>(
	value : any,
	key : number | string | symbol,
	object : T,
	stack : WeakMap<object, unknown>
) => any;

export interface CloneablesMap {
	[ ConstructorName : string ] : Customizer;
}

const hasOwn = Object.prototype.hasOwnProperty;
const propIsEnumerable = Object.prototype.propertyIsEnumerable;
const toString = Object.prototype.toString;

function handleCloneables( v : object ) : unknown {
	if( 'clone' in v && typeof ( v as { clone? : unknown } ).clone === 'function' ) {
		return ( v as { clone : () => unknown } ).clone();
	}
	if( 'cloneNode' in v && typeof ( v as { cloneNode? : unknown } ).cloneNode === 'function' ) {
		return ( v as { cloneNode : ( deep : boolean ) => unknown } ).cloneNode( true );
	}
	if( 'copy' in v && typeof ( v as { copy? : unknown } ).copy === 'function' ) {
		return ( v as { copy : () => unknown } ).copy();
	}
	return;
}

function resolveFromCloneablesMap<T>(
	value : unknown,
	cloneables : CloneablesMap,
	key : number | string | symbol,
	parent : T,
	stack : WeakMap<object, unknown>
)  : { handled : boolean; result : unknown } {
	const ctorName = value !== null && value !== undefined
		? ( value as { constructor?: { name?: string } } ).constructor?.name
		: undefined;
	if( ctorName !== undefined && hasOwn.call( cloneables, ctorName ) ) {
		return {
			handled: true,
			result: cloneables[ ctorName ]( value, key, parent, stack )
		};
	}
	const typeKey = typeof value;
	if( hasOwn.call( cloneables, typeKey ) ) {
		return {
			handled: true,
			result: cloneables[ typeKey ]( value, key, parent, stack )
		};
	}
	return { handled: false, result: undefined };
}

function cloneNodeInternal<T>(
	value : any,
	customizer : Customizer,
	cloneables : CloneablesMap,
	key : number | string | symbol,
	parent : T,
	stack : WeakMap<object, unknown>
) : any {
	if ( customizer !== undefined ) {
		const customResult = customizer( value, key, parent, stack );
		if( customResult !== undefined ) { return customResult }
	}
	if( cloneables !== undefined ) {
		const mapped = resolveFromCloneablesMap( value, cloneables, key, parent, stack );
		if( mapped.handled ) { return mapped.result }
	}
	if( value === null || typeof value !== 'object' ) { return value }
	if( stack.has( value ) ) { return stack.get( value ) }
	if( Array.isArray( value ) ) {
		const len = value.length;
		const copy = new Array( len );
		stack.set( value, copy );
		for ( let i = 0; i < len; i++ ) {
			copy[ i ] = cloneNodeInternal(
				value[ i ],
				customizer,
				cloneables,
				i,
				value as T,
				stack
			);
		}
		copyArrayExtras( value, copy, customizer, cloneables, stack, len );
		return copy;
	}
	const proto = Object.getPrototypeOf( value );
	if( proto === Object.prototype || proto === null ) {
		const copy = proto === null ? Object.create( null ) : {};
		stack.set( value, copy );
		copyObjectProperties( value, copy, customizer, cloneables, stack );
		return copy;
	}
	const cloneableResult = handleCloneables( value );
	if( cloneableResult !== undefined ) { return cloneableResult }
	if( !isEligibleType( value ) ) { return value }
	switch ( toString.call( value ) ) {
		case '[object Date]': return new Date( value.getTime() );
		case '[object RegExp]': {
			const copy = new RegExp( value.source, value.flags );
			copy.lastIndex = value.lastIndex;
			return copy;
		};
		case '[object Map]': {
			const copy = new Map();
			stack.set( value, copy );
			value.forEach(( v : unknown, k : unknown ) => {
				copy.set(
					cloneNodeInternal( k, customizer, cloneables, undefined, value, stack ),
					cloneNodeInternal( v, customizer, cloneables, undefined, value, stack )
				);
			});
			return copy;
		};
		case '[object Set]': {
			const copy = new Set();
			stack.set( value, copy );
			value.forEach(( v : unknown ) => {
				copy.add( cloneNodeInternal( v, customizer, cloneables, undefined, value, stack ) );
			});
			return copy;
		};
		case '[object ArrayBuffer]': return value.slice( 0 );
		case '[object SharedArrayBuffer]': {
			const copy = new SharedArrayBuffer( value.byteLength );
			new Uint8Array( copy ).set( new Uint8Array( value ) );
			return copy;
		};
		case '[object DataView]': return new DataView(
			value.buffer.slice( 0 ), value.byteOffset, value.byteLength
		);
		case '[object Boolean]': return new Boolean( value.valueOf() );
		case '[object Number]': return new Number( value.valueOf() );
		case '[object String]': return new String( value.valueOf() );
		case '[object Error]': {
			const Ctor = value.constructor || Error;
			const copy = new Ctor( value.message );
			if( value.stack !== undefined ) { copy.stack = value.stack; }
			if( value.name !== undefined ) { copy.name = value.name; }
			stack.set( value, copy );
			copyObjectProperties( value, copy, customizer, cloneables, stack );
			return copy;
		};
		case '[object Arguments]': {
			const copy: Record<PropertyKey, unknown> = {};
			stack.set( value, copy );
			copyObjectProperties( value, copy, customizer, cloneables, stack );
			return copy;
		};
	}
	if( ArrayBuffer.isView( value ) ) {
		const TypedCtor = value.constructor as new (
			buffer : ArrayBuffer,
			byteOffset : number,
			length : number
		) => ArrayBufferView;
		return new TypedCtor(
			value.buffer.slice( 0 ) as ArrayBuffer,
			value.byteOffset,
			( value as unknown as { length: number } ).length
		);
	}
	return value;
}

function copyObjectProperties<T>(
	source : Record<PropertyKey, unknown>,
	target : Record<PropertyKey, unknown>,
	customizer : Customizer,
	cloneables : CloneablesMap,
	stack : WeakMap<object, unknown>
) : void {
	const keys = Object.keys( source );
	for( let i = 0, len = keys.length; i < len; i++ ) {
		const k = keys[ i ];
		target[ k ] = cloneNodeInternal(
			source[ k ],
			customizer,
			cloneables,
			k,
			source as unknown as T,
			stack
		);
	}
	copySymbolProperties( source, target, customizer, cloneables, stack );
}

function copyArrayExtras<T>(
	source : Array<unknown>,
	target : Array<unknown>,
	customizer : Customizer,
	cloneables : CloneablesMap,
	stack : WeakMap<object, unknown>,
	arrayLen : number
) : void {
	const keys = Object.keys( source );
	if( keys.length > arrayLen ) {
		for( let i = 0, len = keys.length; i < len; i++ ) {
			const k = keys[ i ];
			if( isArrayIndexKey( k ) ) { continue }
			( target as any )[ k ] = cloneNodeInternal(
				( source as any )[ k ],
				customizer,
				cloneables,
				k,
				source as unknown as T,
				stack
			);
		}
	}
	copySymbolProperties( source as any, target as any, customizer, cloneables, stack );
}

function copySymbolProperties<T>(
	source : Record<PropertyKey, unknown>,
	target : Record<PropertyKey, unknown>,
	customizer : Customizer,
	cloneables : CloneablesMap,
	stack : WeakMap<object, unknown>
) : void {
	const syms = Object.getOwnPropertySymbols( source );
	for( let i = 0, len = syms.length; i < len; i++ ) {
		const sym = syms[ i ];
		if( !propIsEnumerable.call( source, sym ) ) { continue }
		target[ sym ] = cloneNodeInternal(
			source[ sym ],
			customizer,
			cloneables,
			sym,
			source as unknown as T,
			stack
		);
	}
}

function isArrayIndexKey( key : string ) : boolean {
	const idx = +key;
	return Number.isInteger( idx ) && idx >= 0 && `${ idx }` === key;
} 

export function cloneTotal<T, R = T>(
	value : T,
	customizer? : Customizer
) : R;
export function cloneTotal<T, R = T>(
	value : T,
	cloneables? : CloneablesMap
) : R;
export function cloneTotal<T, R = T>(
	value : T,
	customizerOrCloneables? : Customizer | CloneablesMap
) : R {
	const isFn = typeof customizerOrCloneables === 'function';
	const customizer = isFn ? customizerOrCloneables : undefined;
	const cloneables = !isFn && customizerOrCloneables !== null && typeof customizerOrCloneables === 'object'
		? customizerOrCloneables
		: undefined;
	return cloneNodeInternal(
		value,
		customizer,
		cloneables,
		undefined,
		undefined,
		new WeakMap()
	);
}

export default cloneTotal;
