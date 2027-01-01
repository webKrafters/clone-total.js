import { describe, expect, test } from '@jest/globals';

import clonedeep, { type CloneablesMap, type Customizer } from '.';

class CustomNonCloneable {
	public id: number;
	constructor( id: number ) {
		this.id = id;
	}
}

class WithCloneMethod {
	public value: string;
	constructor( value: string ) {
		this.value = value;
	}
	clone() {
		return new WithCloneMethod( `${ this.value }-cloned` );
	}
}

class WithCloneNodeMethod {
	public tag: string;
	constructor( tag: string ) {
		this.tag = tag;
	}
	cloneNode( deep: boolean ) {
		return new WithCloneNodeMethod( `${ this.tag }-${ deep }` );
	}
}

class WithCopyMethod {
	public count: number;
	constructor( count: number ) {
		this.count = count;
	}
	copy() {
		return new WithCopyMethod( this.count + 1 );
	}
}

describe( 'clonedeep(...)', () => {
	test( 'clones primitives, plain objects, null-prototype objects, arrays, and symbol keys', () => {
		expect( clonedeep( 42 ) ).toBe( 42 );
		expect( clonedeep( 'hello' ) ).toBe( 'hello' );
		expect( clonedeep( null ) ).toBeNull();
		expect( clonedeep( undefined ) ).toBeUndefined();

		const sym = Symbol( 'meta' );
		const nonEnumSym = Symbol( 'hidden' );
		const nullProto = Object.assign( Object.create( null ), { nested: true } );
		const arr = Object.assign( [ 1, { a: 2 } ], { extraProp: 'kept' } );

		const original: Record<PropertyKey, any> = {
			num: 10,
			arr,
			nullProto,
			[ sym ]: { ok: true }
		};
		Object.defineProperty( original, nonEnumSym, {
			value: 'secret',
			enumerable: false
		} );

		const cloned = clonedeep( original );
		expect( cloned ).not.toBe( original );
		expect( cloned.arr ).not.toBe( original.arr );
		expect( cloned.arr[ 1 ] ).not.toBe( original.arr[ 1 ] );
		expect( cloned.arr.extraProp ).toBe( 'kept' );
		expect( Object.getPrototypeOf( cloned.nullProto ) ).toBeNull();
		expect( cloned.nullProto ).not.toBe( original.nullProto );
		expect( cloned.nullProto.nested ).toBe( true );
		expect( cloned[ sym ] ).not.toBe( original[ sym ] );
		expect( cloned[ sym ].ok ).toBe( true );
		expect( cloned[ nonEnumSym ] ).toBeUndefined();
	} );

	test( 'handles circular references cleanly', () => {
		const circular: Record<string, any> = { name: 'root' };
		circular.self = circular;
		circular.list = [ circular ];

		const cloned = clonedeep( circular );
		expect( cloned ).not.toBe( circular );
		expect( cloned.self ).toBe( cloned );
		expect( cloned.list[ 0 ] ).toBe( cloned );
	} );

	test( 'clones built-in structured types (Date, RegExp, Map, Set, ArrayBuffer, SharedArrayBuffer, DataView, TypedArrays, Boxed Primitives, Error, Arguments)', () => {
		const date = new Date( '2026-01-01T00:00:00.000Z' );
		const regex = /abc/gi;
		regex.lastIndex = 2;

		const map = new Map<any, any>( [ [ { k: 1 }, { v: 2 } ] ] );
		const set = new Set<any>( [ { item: 1 } ] );

		const ab = new Uint8Array( [ 1, 2, 3, 4 ] ).buffer;
		const sab = new SharedArrayBuffer( 4 );
		new Uint8Array( sab ).set( [ 9, 8, 7, 6 ] );
		const dv = new DataView( ab, 1, 2 );
		const u8 = new Uint8Array( [ 10, 20 ] );

		const err = Object.assign( new TypeError( 'boom' ), { code: 'E_BOOM' } );

		function makeArgs( ..._args: Array<any> ) {
			return arguments;
		}
		const argsObj = makeArgs( 'x', { y: 1 } );

		const input = {
			date,
			regex,
			map,
			set,
			ab,
			sab,
			dv,
			u8,
			boolObj: new Boolean( true ),
			numObj: new Number( 7 ),
			strObj: new String( 'abc' ),
			err,
			argsObj
		};

		const cloned = clonedeep( input );
		expect( cloned.date ).not.toBe( date );
		expect( cloned.date.getTime() ).toBe( date.getTime() );
		expect( cloned.regex ).not.toBe( regex );
		expect( cloned.regex.source ).toBe( 'abc' );
		expect( cloned.regex.flags ).toBe( 'gi' );
		expect( cloned.regex.lastIndex ).toBe( 2 );
		expect( cloned.map ).not.toBe( map );
		expect( cloned.map.size ).toBe( 1 );
		expect( cloned.set ).not.toBe( set );
		expect( cloned.set.size ).toBe( 1 );
		expect( cloned.ab ).not.toBe( ab );
		expect( new Uint8Array( cloned.ab ) ).toEqual( new Uint8Array( [ 1, 2, 3, 4 ] ) );
		expect( cloned.sab ).not.toBe( sab );
		expect( new Uint8Array( cloned.sab ) ).toEqual( new Uint8Array( [ 9, 8, 7, 6 ] ) );
		expect( cloned.dv ).not.toBe( dv );
		expect( cloned.dv.getUint8( 0 ) ).toBe( 2 );
		expect( cloned.u8 ).not.toBe( u8 );
		expect( cloned.u8 ).toEqual( new Uint8Array( [ 10, 20 ] ) );
		expect( cloned.boolObj ).not.toBe( input.boolObj );
		expect( cloned.boolObj.valueOf() ).toBe( true );
		expect( cloned.numObj ).not.toBe( input.numObj );
		expect( cloned.numObj.valueOf() ).toBe( 7 );
		expect( cloned.strObj ).not.toBe( input.strObj );
		expect( cloned.strObj.valueOf() ).toBe( 'abc' );
		expect( cloned.err ).not.toBe( err );
		expect( cloned.err.message ).toBe( 'boom' );
		expect( ( cloned.err as any ).code ).toBe( 'E_BOOM' );
		expect( cloned.argsObj ).toEqual( { 0: 'x', 1: { y: 1 } } );
	} );

	test( 'invokes .clone(), .cloneNode(true), and .copy() methods and returns non-cloneable custom instances by reference', () => {
		const nonCloneable = new CustomNonCloneable( 99 );
		const weakMap = new WeakMap();
		const input = {
			a: new WithCloneMethod( 'item' ),
			b: new WithCloneNodeMethod( 'div' ),
			c: new WithCopyMethod( 5 ),
			d: nonCloneable,
			e: weakMap
		};

		const cloned = clonedeep( input );
		expect( cloned.a ).toBeInstanceOf( WithCloneMethod );
		expect( cloned.a.value ).toBe( 'item-cloned' );
		expect( cloned.b ).toBeInstanceOf( WithCloneNodeMethod );
		expect( cloned.b.tag ).toBe( 'div-true' );
		expect( cloned.c ).toBeInstanceOf( WithCopyMethod );
		expect( cloned.c.count ).toBe( 6 );
		expect( cloned.d ).toBe( nonCloneable );
		expect( cloned.e ).toBe( weakMap );
	} );

	test( 'supports Customizer function as 2nd argument', () => {
		const customizer: Customizer = ( val, key ) => {
			if ( key === 'secret' ) { return '[REDACTED]' }
		};

		const cloned = clonedeep( { name: 'Alice', secret: '12345' }, customizer );
		expect( cloned ).toEqual( { name: 'Alice', secret: '[REDACTED]' } );
	} );

	test( 'supports CloneablesMap keyed by ConstructorName or typeof as 2nd argument', () => {
		const cloneables: CloneablesMap = {
			CustomNonCloneable: ( inst: CustomNonCloneable ) => new CustomNonCloneable( inst.id * 10 ),
			bigint: ( n: bigint ) => n + 1n
		};

		const original = {
			entity: new CustomNonCloneable( 7 ),
			big: 10n,
			nil: null,
			undef: undefined,
			plain: 'unchanged'
		};

		const cloned = clonedeep( original, cloneables );
		expect( cloned.entity ).not.toBe( original.entity );
		expect( cloned.entity ).toBeInstanceOf( CustomNonCloneable );
		expect( cloned.entity.id ).toBe( 70 );
		expect( cloned.big ).toBe( 11n );
		expect( cloned.plain ).toBe( 'unchanged' );
	} );

	test( 'recognizes and applies the new client altered constructor', () => {
		const errNoCtor = new Error( 'fallback-ctor' );
		Object.defineProperty( errNoCtor, 'constructor', { value: undefined } );
		expect( clonedeep( errNoCtor ).message ).toBe( 'fallback-ctor' );
	} );

	test( 'gives customizer and CloneablesMap precedence over instance .clone(), .cloneNode(), and .copy() methods', () => {
		const item = new WithCloneMethod( 'orig' );
	
		const viaCustomizer = clonedeep( item, () => new WithCloneMethod( 'customizer-override' ) );
		expect( viaCustomizer.value ).toBe( 'customizer-override' );
	
		const viaMap = clonedeep( item, {
			WithCloneMethod: () => new WithCloneMethod( 'map-override' )
		} );
		expect( viaMap.value ).toBe( 'map-override' );
	} );
} );

