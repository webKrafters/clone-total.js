# Clone Total
<p align="center">
	<a href="https://typescriptlang.org">
		<img alt="TypeScript" src="https://badgen.net/badge/icon/typescript?icon=typescript&label">
	</a>
	<a href="https://github.com/webKrafters/clone-total.js/actions">
		<img alt="GitHub Workflow Status" src="https://img.shields.io/github/actions/workflow/status/webKrafters/clone-total.js/test.yml">
	</a>
	<a href="https://coveralls.io/github/webKrafters/clone-total">
		<img alt="coverage" src="https://img.shields.io/coveralls/github/webKrafters/clone-total.js">
	</a>
	<img alt="NPM" src="https://img.shields.io/npm/l/@webkrafters/clone-total">
	<img alt="Maintenance" src="https://img.shields.io/maintenance/yes/2032">
	<img src="https://img.shields.io/badge/minzipped size-1.68%20kB-blue"
		alt="minzipped size"
		data-src="https://img.shields.io/badge/minzipped size-{wk-badge-encode-size}-blue"
	>
	<a href="https://www.npmjs.com/package/@webKrafters/clone-total">
		<img alt="Downloads" src="https://img.shields.io/npm/dt/@webkrafters/clone-total.svg">
	</a>
	<img alt="GitHub package.json version" src="https://img.shields.io/github/package-json/v/webKrafters/clone-total.js">
</p>

<ul>
	<li>
        Zero-dependency, high-speed deep cloner for JavaScript and TypeScript values.
    </li>
	<li>
        Deeply clones plain objects, null-prototype objects (<code>Object.create(null)</code>), arrays (including expando properties), enumerable <code>Symbol</code> keys, circular references, <code>Date</code>, <code>RegExp</code>, <code>Map</code>, <code>Set</code>, <code>ArrayBuffer</code>, <code>SharedArrayBuffer</code>, <code>DataView</code>, TypedArrays, boxed primitives, <code>Error</code> subclasses, and <code>Arguments</code>.
    </li>
	<li>
        Automatically delegates to <a href="#auto-cloneable"><b><code>.clone()</code></b></a>, <a href="#auto-cloneable"><b><code>.cloneNode(true)</code></b></a>, or <a href="#auto-cloneable"><b><code>.copy()</code></b></a> when defined on an object.
    </li>
	<li>
        Preserves non-cloneable custom class instances, functions, <code>WeakMap</code>, <code>WeakSet</code>, and <code>Promise</code> by reference unless handled via a <a href="#customizer"><b><code>Customizer</code></b></a> or <a href="#cloneablesmap"><b><code>CloneablesMap</code></b></a>.
    </li>
</ul>

---

<p><b>Name:</b> @webkrafters/clone-total</p>

<p>
	<b>Install:</b><br />
	<code>npm i -S @webkrafters/clone-total</code><br />
	<b>[Retired]</b> npm i -S clone-total
</p>

---

## Usage

```ts
import clonedeep from '@webkrafters/clone-total';
const copy = clonedeep( value );
const customCopy = clonedeep( value, customizer );
const mappedCopy = clonedeep( value, cloneablesMap );
```

## Parameters

<table>
	<thead>
		<th></th>
		<th align="center">NAME</th>
		<th>DESCRIPTION</th>
		<th align="center">TYPE</th>
		<th align="center">DEFAULT</th>
	</thead>
	<tbody>
		<tr>
			<td>1.</td>
			<td align="center"><b>value</b></td>
			<td>The value or nested object graph to deeply clone.</td>
			<td align="center"><code>T</code></td>
			<td align="center">N.A.</td>
		</tr>
		<tr>
			<td>2.</td>
			<td align="center">
				<b>customizer</b><br />or<br /><b>cloneables</b>
				<i>[optional]</i>
			</td>
			<td>
				Either a per-node <code>Customizer</code> callback returning a replacement value (or <code>undefined</code> to fall back to default cloning), or a <code>CloneablesMap</code> mapping constructor names / <code>typeof</code> tags to clone factory functions.
			</td>
			<td align="center">
				<code>Customizer</code><br />
				  or<br />
				<code>CloneablesMap</code>
			</td>
			<td align="center"><code>undefined</code></td>
		</tr>
	</tbody>
</table>

---

## Examples

### 1. Standard Deep Cloning (Objects, Arrays, Built-ins & Circular Graphs)

```ts
import clonedeep from '@webkrafters/clone-total';

const sym = Symbol( 'meta' );
const original: Record<PropertyKey, any> = {
    createdAt: new Date( '2026-01-01T00:00:00.000Z' ),
    tags: new Set([ 'fast', 'typed' ]),
    scores: new Map([[ 'alice', 98 ]]),
    buffer: new Uint8Array([ 1, 2, 3]),
    [ sym ]: {
        internal: true
    }
};
original.self = original;
const cloned = clonedeep( original );
// cloned !== original
// cloned.self === cloned (circular references preserved)
// cloned[ sym ] !== original[ sym ]
```

<h3 id="auto-cloneable">
    2. Custom Cloneable Methods (<code>.clone()</code>, <code>.cloneNode(true)</code>, <code>.copy()</code>)
</h3>

Objects implementing `.clone()`, `.cloneNode(deep)`, or `.copy()` are cloned automatically via their own method:

```ts
import clonedeep from '@webkrafters/clone-total';
class Money {
    constructor( public amount: number, public currency: string ) {}
    copy() {
        return new Money( this.amount, this.currency );
    }
}
const invoice = { total: new Money( 250, 'USD' ) };
const cloned = clonedeep( invoice );
// cloned.total instanceof Money === true
// cloned.total !== invoice.total
```

<h3 id="cloneablesmap">
    3. Injecting Factories for Third-Party / Non-Cloneable Types (<code>CloneablesMap</code>)
</h3>

Pass a `CloneablesMap` keyed by `constructor.name` or `typeof` to clone classes you do not own without modifying their prototypes:

```ts
import clonedeep, {
    type CloneablesMap
} from '@webkrafters/clone-total';

class ExternalClient {
    constructor( public endpoint: string ) {}
}

const cloneables: CloneablesMap = {
   ExternalClient: ( client: ExternalClient ) => new ExternalClient( client.endpoint ),
   URL: ( url: URL ) => new URL( url.href ),
   bigint: ( n: bigint ) => n
};

const state = {
    api: new ExternalClient( 'example.com' ),
    homepage: new URL( 'https://example.com' ),
    count: 10n
};

const cloned = clonedeep( state, cloneables );
// cloned.api !== state.api && (
//    cloned.api instanceof ExternalClient
// )
// cloned.homepage !== state.homepage && (
//     cloned.homepage instanceof URL
// )
```

<h3 id="customizer">
    4. Per-Node <code>Customizer</code> Function
</h3>

```ts
import clonedeep, {
    type Customizer
} from '@webkrafters/clone-total';

const redactSecrets: Customizer = ( value, key ) => {
    if( key === 'password' || key === 'token' ) {
        return '[REDACTED]';
    }
    // fall back to standard deep cloning
};

const safeCopy = clonedeep({
    user: 'ada',
    token: 'xyz-123'
}, redactSecrets );
// => { user: 'ada', token: '[REDACTED]' }
```
---

# License

MIT
