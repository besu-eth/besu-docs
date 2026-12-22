---
title: Migrate from IBFT 2.0 to QBFT
description: Migrate an existing IBFT 2.0 private network to QBFT consensus.
sidebar_position: 5
keywords: [IBFT 2.0, QBFT, consensus migration, private network, startBlock]
---

# Migrate from IBFT 2.0 to QBFT

You can migrate a live [IBFT 2.0](ibft.md) network to [QBFT](qbft.md) consensus by updating the
genesis file to include a QBFT configuration section with a future migration block.

## Prerequisites

- A running IBFT 2.0 private network.

## Steps

### 1. Choose a migration block

Choose a block number that gives you enough time to update and restart all nodes in the network.
The migration block must be greater than the current chain head when you restart each node.

Get the current chain head block number using [`eth_blockNumber`](../../../../public-networks/reference/api/eth/client.md#eth_blocknumber):

```bash
curl -X POST --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' \
  http://<NODE_URL>:8545
```

### 2. Update the genesis file

Add a `qbft` section to the existing genesis file.
Keep the original `ibft2` section intact; Besu uses both sections to detect and configure the
migration.

```json title="Example migration genesis file"
{
  "config": {
    "chainId": 1337,
    "berlinBlock": 0,
    "ibft2": {
      "blockperiodseconds": 2,
      "epochlength": 30000,
      "requesttimeoutseconds": 4,
      "blockreward": "5000000000000000000"
    },
    "qbft": {
      "blockperiodseconds": 2,
      "epochlength": 30000,
      "requesttimeoutseconds": 4,
      "blockreward": "5000000000000000000",
      "startBlock": <MIGRATION_BLOCK_NUMBER>
    }
  },
  "nonce": "0x0",
  "timestamp": "0x58ee40ba",
  "extraData": "<EXISTING_IBFT2_EXTRA_DATA>",
  "gasLimit": "0x1fffffffffffff",
  "difficulty": "0x1",
  "mixHash": "0x63746963616c2062797a616e74696e65206661756c7420746f6c6572616e6365",
  "alloc": {}
}
```

Ensure these fields are set:

- `qbft.startBlock` - The migration block number you chose in step 1.
  The value must be greater than 0 and greater than the current chain head when you restart each node.
- `extraData` - The `extraData` value from your existing genesis file.
  This field encodes the initial validator set for the IBFT 2.0 genesis block and remains valid after
  migration because Besu reads the validator set from block headers.

From the migration block onwards, Besu uses only the `qbft` section.
The `qbft` section doesn't inherit any values from the `ibft2` section, and any option you leave out
takes its QBFT default value.
For example:

- If you leave out `blockreward`, validators receive no block reward after the migration block.
- If you leave out `miningbeneficiary`, block rewards go to the validator that proposed each block.
- If you leave out `blockperiodseconds`, the block period becomes 1 second.

To keep the same network behavior, copy every option from the `ibft2` section to the `qbft` section,
including `blockreward`, `miningbeneficiary`, `emptyblockperiodseconds`, and any
[advanced configuration options](qbft.md#advanced-configuration-options) you set.
To change the network behavior after the migration block, set different values in the `qbft`
section, for example a shorter `blockperiodseconds`.

#### Move transitions to QBFT

If your genesis file has [transitions](ibft.md#transitions) under `transitions.ibft2`, Besu applies
them only to blocks before the migration block.
To make a change take effect at or after the migration block, for example a block reward change or
[a change to the validators](add-validators-without-voting.md), add it under `transitions.qbft`
instead.

```json title="Example transitions in a migration genesis file"
{
  "config": {
    ...
    "transitions": {
      "ibft2": [
        {
          "block": <BLOCK_BEFORE_MIGRATION>,
          "blockreward": "6000000000000000000"
        }
      ],
      "qbft": [
        {
          "block": <BLOCK_AFTER_MIGRATION>,
          "blockreward": "7000000000000000000"
        }
      ]
    }
  },
  ...
}
```

### 3. Restart all nodes with the updated genesis

Before the network reaches the migration block, restart each node with the updated genesis file:

```bash
besu \
  --genesis-file=<PATH_TO_UPDATED_GENESIS> \
  --data-path=<DATA_DIRECTORY> \
  <OTHER_FLAGS>
```

Nodes automatically register both the IBFT 2.0 and QBFT wire protocols so they can communicate
before and after the migration block.

If you use the [IBFT 2.0 API methods](../../../reference/api/ibft.md), also include `QBFT` in the
[`--rpc-http-api`](../../../../public-networks/reference/options.md#rpc-http-api) or
[`--rpc-ws-api`](../../../../public-networks/reference/options.md#rpc-ws-api) option when you restart.
During and after the migration, Besu serves both the `ibft_*` and
[`qbft_*`](../../../reference/api/qbft.md) methods.
[`qbft_getValidatorsByBlockNumber`](../../../reference/api/qbft.md#qbft_getvalidatorsbyblocknumber)
also returns the validators for blocks before the migration block.

:::tip
Restart validator nodes one at a time and confirm each node is peering correctly before restarting
the next one.
Because IBFT 2.0 requires a super-majority of validators to produce blocks, losing more than 1/3 of
validators during the restart window will stall the network.
:::

:::warning
If any node is still using the old genesis configuration at the migration block, that node will fork
from the network.
:::

Any node you add to the network later, including a node that syncs from genesis, must also use the
updated genesis file.

### 4. Verify the migration

When the network reaches the migration block, Besu handles the cutover from IBFT 2.0 to QBFT
automatically.
Confirm that the network has switched to QBFT by checking the node logs for the migration block number.
From the migration block onwards, imported and produced block log lines are tagged `QbftBesuControllerBuilder`.
For example:

```bash
2026-07-29 09:15:12.071+00:00 | pool-8-thread-1 | INFO  | QbftBesuControllerBuilder | Imported empty block #100 / 0 tx / 0 pending / 0 (0.0%) gas / (0x6fc47ada7146d75f6a46911d8d4038795b0c99970bbd4ce0c6d6aa60955f66fe)
2026-07-29 09:15:14.051+00:00 | pool-8-thread-1 | INFO  | QbftBesuControllerBuilder | Imported empty block #101 / 0 tx / 0 pending / 0 (0.0%) gas / (0x3cb663880a65103266b11a8d8631beca5c482d515ac287125aa077b2e31b80b0)
```

## Add and remove validators across the migration

QBFT starts a new validator vote count at the migration block.
A vote that hasn't added or removed a validator by the migration block doesn't carry over to QBFT,
and neither do votes still pending on a node.
To continue a vote, propose it again after the migration block using
[`qbft_proposeValidatorVote`](../../../reference/api/qbft.md#qbft_proposevalidatorvote).

:::warning
A node started before the migration block doesn't apply validator votes proposed on it after the
migration block.
The vote is accepted and listed by [`qbft_getPendingVotes`](../../../reference/api/qbft.md#qbft_getpendingvotes),
but no block includes it.
Restart each validator after the migration block before you propose validator votes.
:::

The migration keeps [block header validator selection](qbft.md#add-and-remove-validators-using-block-headers).
To use [contract validator selection](qbft.md#add-and-remove-validators-using-a-smart-contract),
first migrate to QBFT, then
[swap validator management methods](qbft.md#swap-validator-management-methods) using a transition at
a later block.

## Roll back the migration

Before the network reaches the migration block, you can cancel the migration by restarting every node
with the original genesis file.

:::danger You cannot roll back after the migration block

After the network passes the migration block, you cannot roll back the migration.
Blocks from the migration block onwards are QBFT blocks, and only nodes using the migration genesis
file can validate them.

:::
