import { describe, expect, test } from '@jest/globals';

import verify from './clonedeep-eligibility-check';

describe( 'verify(...)', () => {
	test( 'is positive for values with known types', () => {
		const value = 8;
		expect( verify( value ) ).toEqual({
			isEligible: true,
			typeName: 'Number',
			value
		});
	} );
	test( 'is positive for null', () => {
		const value = null;
		expect( verify( value ) ).toEqual({
			isEligible: true,
			typeName: 'null',
			value
		});
	} );
	test( 'is positive for undefined', () => {
		const value = undefined;
		expect( verify( value ) ).toEqual({
			isEligible: true,
			typeName: 'undefined',
			value
		});
	} );
	test( 'is positive for null-prototype objects', () => {
		const value = Object.create( null );
		expect( verify( value ) ).toEqual({
			isEligible: true,
			typeName: 'Object',
			value
		});
	} );
	test( 'is negative for values with unknown types', () => {
		class Test {}
		const value = new Test();
		expect( verify( value ) ).toEqual({
			isEligible: false,
			typeName: 'Test',
			value
		});
	} );
	describe( 'Anonymous classes', () => {
		test( 'returns Unknown and isEligible: false by default', () => {
			const value = new ( class {} )();
			expect( verify( value ) ).toEqual({
				isEligible: false,
				typeName: 'Unknown',
				value
			});
		} );
		test( 'returns Var Name and isEligible: false when referencible', () => {
			const Anon = class {};
			const value = new Anon();
			expect( verify( value ) ).toEqual({
				isEligible: false,
				typeName: 'Anon',
				value
			});
		} );
	} );
} );
