---
title: Use JSON-RPC over HTTP, WS, and IPC
sidebar_position: 1
description: How to access the Besu API using JSON-RPC
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Use JSON-RPC over HTTP, WebSocket, and IPC

JSON-RPC APIs allow you to interact with your node. JSON-RPC endpoints are not enabled by default.

:::caution

You should secure access to your node's JSON-RPC endpoints. Users with access to your node via JSON-RPC can make calls directly to your node, causing your node to consume resources.

:::

To enable JSON-RPC over HTTP or WebSocket, use the [`--rpc-http-enabled`](../../reference/options.md#rpc-http-enabled) and [`--rpc-ws-enabled`](../../reference/options.md#rpc-ws-enabled) options.

To enable JSON-RPC over an [IPC socket](index.md#socket-path), use the `--Xrpc-ipc-enabled` option.

:::caution

`--Xrpc-ipc-enabled` is an early access option.

:::

Subscription methods (`eth_subscribe`, `eth_unsubscribe`) are supported over IPC as well as WebSocket, but not over HTTP. See [RPC Pub/Sub over WebSockets and IPC](rpc-pubsub.md).

## Geth console

The geth console is a REPL (Read, Evaluate, & Print Loop) JavaScript console. Use JSON-RPC APIs supported by geth and Besu directly in the console.

To use the geth console with Besu:

1. Start Besu with the [`--rpc-http-enabled`](../../reference/options.md#rpc-http-enabled) or `--Xrpc-ipc-enabled`
   option.

2. Specify which APIs to enable using the [`--rpc-http-api`](../../reference/options.md#rpc-http-api) or
   `--Xrpc-ipc-api` option.

3. Start the geth console specifying the JSON-RPC endpoint:

    <Tabs>

    <TabItem value="HTTP endpoint" label="HTTP endpoint" default>

   ```bash
   geth attach http://localhost:8545
   ```

    </TabItem>

    <TabItem value="IPC endpoint" label="IPC endpoint">

   ```bash
   geth attach /path/to/besu.ipc
   ```

    </TabItem>

    </Tabs>

4. Use the geth console to call [JSON-RPC API methods](../../reference/api/index.md) that geth and Besu share.

   ```bash
   eth.syncing
   ```

## JSON-RPC authentication

Besu disables [Authentication](authenticate.md) by default.

## HTTP and WebSocket requests

### HTTP

To make RPC requests over HTTP, you can use [`curl`](https://curl.haxx.se/download.html).

<Tabs>

<TabItem value="Syntax" label="Syntax" default>

```bash
curl -X POST --data '{"jsonrpc":"2.0","id":<request-ID>,"method":"<method-name>","params":[<method-parameters>]}' <JSON-RPC-http-endpoint:port> -H "Content-Type: application/json"
```

</TabItem>

<TabItem value="curl HTTP request" label="curl HTTP request">

```bash
curl -X POST --data '{"jsonrpc":"2.0","id":"1","method":"eth_blockNumber","params":[]}' http://127.0.0.1:8555/ -H "Content-Type: application/json"
```

</TabItem>

<TabItem value="JSON result" label="JSON result">

```json
{
  "jsonrpc": "2.0",
  "id": "1",
  "result": "0x60e"
}
```

</TabItem>

</Tabs>

You can use `curl` to make multiple RPC requests (batch requests) over HTTP at the same time. Send the requests as an array, and receive an array of responses.

The default number of allowed requests in an RPC batch request is `1024`.
This limit applies to batch requests over HTTP, WebSocket, and IPC.
Use the [`--rpc-http-max-batch-size`](../../reference/options.md#rpc-http-max-batch-size) command line option to update the default value.

<Tabs>

<TabItem value="curl HTTP request" label="curl HTTP request" default>

```bash
curl -X POST --data '[{"jsonrpc":"2.0","id":"1","method":"eth_blockNumber","params":[]}, {"jsonrpc":"2.0","id":"2","method":"admin_peers","params":[]}]' http://127.0.0.1:8555/ -H "Content-Type: application/json"
```

</TabItem>

<TabItem value="JSON result" label="JSON result">

```json
[
  {
    "jsonrpc": "2.0",
    "id": "1",
    "result": "0x60e"
  },
  {
    "jsonrpc": "2.0",
    "id": "2",
    "result": []
  }
]
```

</TabItem>

</Tabs>

### WebSocket

To make RPC requests over WebSocket, you can use [`wscat`](https://github.com/websockets/wscat), a Node.js based command-line tool.

First connect to the WebSocket server using `wscat` (you only need to connect once per session):

```bash
wscat -c ws://<JSON-RPC-ws-endpoint:port>
```

After you establish a connection, the terminal displays a '>' prompt. Send individual requests as a JSON data package at each prompt.

<Tabs>

<TabItem value="Syntax" label="Syntax" default>

```bash
{"jsonrpc":"2.0","id":<request-ID>,"method":"<method-name>","params":[<method-parameters>]}
```

</TabItem>

<TabItem value="wscat WS request" label="wscat WS request">

```bash
{"jsonrpc":"2.0","id":"1","method":"eth_blockNumber","params":[]}
```

</TabItem>

<TabItem value="JSON result" label="JSON result">

```json
{
  "jsonrpc": "2.0",
  "id": "1",
  "result": "0x23"
}
```

</TabItem>

</Tabs>

You can use `wscat` to make multiple RPC requests over WebSocket at the same time. Send the requests as an array, and receive an array of responses.

<Tabs>

<TabItem value="wscat WS request" label="wscat WS request">

```bash
[{"jsonrpc":"2.0","id":"1","method":"eth_blockNumber","params":[]}, {"jsonrpc":"2.0","id":"2","method":"admin_peers","params":[]}]
```

</TabItem>

<TabItem value="JSON result" label="JSON result">

```json
[
  {
    "jsonrpc": "2.0",
    "id": "1",
    "result": "0x23"
  },
  {
    "jsonrpc": "2.0",
    "id": "2",
    "result": []
  }
]
```

</TabItem>

</Tabs>

:::note

`wscat` does not support headers. [Authentication](authenticate.md) requires you to pass an authentication token in the request header. To use authentication with WebSocket, you need an app that supports headers.

:::

## Readiness and liveness endpoints

Besu provides readiness and liveness endpoints to confirm the Besu node status.
Both return a `200 OK` HTTP status when ready or live, and a `503 Service Unavailable` HTTP status if not ready or live.

### Readiness

By default, the readiness check requires a connected peer and the node to be within two blocks of the best known block. If you have [disabled P2P communication](../../reference/options.md#p2p-enabled), you do not need peers. A live node with P2P disabled is always ready.

Use the query parameters `minPeers` and `maxBlocksBehind` to adjust the number of peers required and the number of blocks tolerance.

<Tabs>

<TabItem value="Readiness endpoint" label="Readiness endpoint" default>

```bash
http://<JSON-RPC-HTTP-endpoint:port>/readiness
```

</TabItem>

<TabItem value="curl request example" label="curl request example">

```bash
curl -v 'http://localhost:8545/readiness'
```

</TabItem>

<TabItem value="Query params example">

```bash
curl -v 'http://localhost:8545/readiness?minPeers=0&maxBlocksBehind=10'
```

</TabItem>

<TabItem value="Response example">

```json
{
  "status": "DOWN",
  "checks": {
    "peers": {
      "status": true,
      "currentPeers": 5,
      "requiredPeers": 1
    },
    "sync": {
      "status": false,
      "blocksBehind": 150,
      "maxBlocksBehind": 2
    }
  }
}
```

</TabItem>

</Tabs>

The readiness response object contains the following fields:

- `status`: _string_ - Readiness status of the node, either `UP` or `DOWN`.

- `checks`: _object_ - Peer and sync diagnostics.
  Included when at least one check has details.

  - `peers`: _object_ - Peer connectivity diagnostics.
    Included only when [P2P communication](../../reference/options.md#p2p-enabled) is enabled.

    - `status`: _boolean_ - Whether the peer requirement is met.

    - `currentPeers`: _number_ - Number of connected peers.

    - `requiredPeers`: _number_ - Minimum number of peers required, from the `minPeers` query parameter or the
      default of `1`.
      Omitted when `minPeers` is invalid.

    - `error`: _string_ - Included when the `minPeers` query parameter is invalid.

  - `sync`: _object_ - Sync diagnostics.
    Included only when sync status is available.

    - `status`: _boolean_ - Whether the node is within the block tolerance.

    - `blocksBehind`: _number_ - Number of blocks the node is behind the best known block.

    - `maxBlocksBehind`: _number_ - Maximum number of blocks the node can be behind, from the
      `maxBlocksBehind` query parameter or the default of `2`.
      Omitted when `maxBlocksBehind` is invalid.

    - `error`: _string_ - Included when the `maxBlocksBehind` query parameter is invalid.

### Liveness

The liveness check requires the JSON-RPC server to be up. You can use the endpoint to verify that the node can respond to RPC calls. The `status` in the response will always be `UP`.

<Tabs>

<TabItem value="Liveness endpoint" label="Liveness endpoint" default>

```bash
http://<JSON-RPC-HTTP-endpoint:port>/liveness
```

</TabItem>

<TabItem value="curl request example" label="curl request example">

```bash
curl -v 'http://localhost:8545/liveness'
```

</TabItem>

<TabItem value="Response">

```json
{
  "status": "UP"
}
```

</TabItem>

</Tabs>

## API methods enabled by default

Besu enables the `ETH`, `NET`, and `WEB3` API methods by default.

To enable the `ADMIN`, `DEBUG`, `EEA`, `IBFT`, `MINER`, `PERM`, `PLUGINS`, `PRIV`, `TRACE`, and `TXPOOL` API methods, use the [`--rpc-http-api`](../../reference/options.md#rpc-http-api), [`--rpc-ws-api`](../../reference/options.md#rpc-ws-api), or `--Xrpc-ipc-api` options.

:::caution

`--Xrpc-ipc-api` is an early access option.

:::

## Block parameter

When you make requests that might have different results depending on the block accessed, the block
parameter specifies the block.
Methods such as [`eth_getTransactionByBlockNumberAndIndex`](../../reference/api/eth/transaction.md#eth_gettransactionbyblocknumberandindex)
have a block parameter.

The block parameter can have one of the following values:

- `blockNumber` : _quantity_ - The block number, specified in hexadecimal.
  `0x0` represents the genesis block.
- `blockHash` : _string_ or _object_ - 32-byte block hash or JSON object specifying the block hash.
  If using a JSON object, you can specify `requireCanonical` to indicate whether the block must be a
  canonical block.
  See [this example](https://github.com/besu-eth/besu/blob/a2dedb0b2c7980cdc35db8eb4c094f2eb0dc7deb/ethereum/api/src/test/resources/org/hyperledger/besu/ethereum/api/jsonrpc/eth/eth_getBalance_blockHashObjectCanonical.json).

  <details>
  <summary>Methods that support `blockHash`</summary>
  <div>

  Only the following methods support the `blockHash` parameter:

  - [`debug_accountAt`](../../reference/api/debug/state-node.md#debug_accountat)
  - [`debug_executionWitness`](../../reference/api/debug/getters.md#debug_executionwitness)
  - [`debug_getRawBlockAccessList`](../../reference/api/debug/getters.md#debug_getrawblockaccesslist)
  - [`debug_getRawReceipts`](../../reference/api/debug/getters.md#debug_getrawreceipts)
  - [`debug_setHead`](../../reference/api/debug/state-node.md#debug_sethead)
  - [`debug_traceCall`](../../reference/api/debug/trace.md#debug_tracecall)
  - [`eth_call`](../../reference/api/eth/execute.md#eth_call)
  - [`eth_createAccessList`](../../reference/api/eth/execute.md#eth_createaccesslist)
  - [`eth_estimateGas`](../../reference/api/eth/execute.md#eth_estimategas)
  - [`eth_getBalance`](../../reference/api/eth/state.md#eth_getbalance)
  - [`eth_getBlockAccessList`](../../reference/api/eth/block.md#eth_getblockaccesslist)
  - [`eth_getBlockReceipts`](../../reference/api/eth/block.md#eth_getblockreceipts)
  - [`eth_getCode`](../../reference/api/eth/state.md#eth_getcode)
  - [`eth_getProof`](../../reference/api/eth/state.md#eth_getproof)
  - [`eth_getStorageAt`](../../reference/api/eth/state.md#eth_getstorageat)
  - [`eth_getStorageValues`](../../reference/api/eth/state.md#eth_getstoragevalues)
  - [`eth_getTransactionCount`](../../reference/api/eth/state.md#eth_gettransactioncount)
  - [`eth_simulateV1`](../../reference/api/eth/execute.md#eth_simulatev1)

  </div>
  </details>

- `earliest` : _tag_ - The earliest (genesis) block.
- `latest` : _tag_ - The most recent block.
- `pending` : _tag_ - The next anticipated block, except in the following cases:
  - For some methods (specified in their parameter description), `pending` returns the
    same value as `latest`.
  - For [`eth_getTransactionCount`](../../reference/api/eth/state.md#eth_gettransactioncount),
    `pending` refers to the most recent block plus pending transactions.
  - For [`qbft_getValidatorsByBlockNumber`](../../../private-networks/reference/api/qbft.md#qbft_getvalidatorsbyblocknumber),
    `pending` returns a list of validators that will be used to produce the next block.
- `finalized` : _tag_ - The most recent crypto-economically secure block.
  It cannot be reorganized outside manual intervention driven by community coordination.
- `safe` : _tag_ - The most recent block that is safe from reorganization under honest majority and
  certain synchronicity assumptions.
