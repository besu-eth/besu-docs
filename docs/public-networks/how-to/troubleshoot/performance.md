---
description: Troubleshoot poor performance and resource constraints.
sidebar_label: Troubleshoot performance
sidebar_position: 3
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Troubleshoot performance

Your hardware, machine environment, and node configuration can affect your node's ability to serve
requests and perform [validator duties](../../concepts/proof-of-stake/index.md), including
[attestation performance](../../concepts/proof-of-stake/attestations.md).

If you notice high resource usage when [monitoring your node](../monitor/index.md), try the following suggestions.

## Disable swapping

Besu is an I/O intensive application, especially during sync, so enabling swapping hurts Besu's performance.
You can disable swap at the OS level.
[This article](https://www.tecmint.com/disable-swap-partition/) provides information on how to
disable swap (and caveats).

## Use a faster disk

Use a high performance SSD disk with NVMe, since Besu's performance bottleneck is often slow disk I/O.

## Configure memory and RAM

If you have RAM constraints, use [OpenJ9](../../get-started/system-requirements.md) if you're
running on `x86_64` Linux architecture to reduce memory usage.

Review and change your [Java heap size](../configure-java/manage-memory.md) if necessary.
5 GB is an appropriate limit.
Higher values may improve sync time, but can be reduced after completing sync.
 
Ensure Besu is using [jemalloc](../../get-started/install/binary-distribution.md).

### Enable RocksDB high spec

If you have 32 GB RAM or more, set the `--Xplugin-rocksdb-high-spec-enabled` configuration option
to `true`.
Don't use this on RAM machines with 16 GB RAM or less if you're running a consensus client on the
same hardware.
Besu logs a warning at startup if you use this option with less than 24 GB RAM.
The [performance profiles](../configure-besu/profile.md#performance-profiles) also enable this option.

:::caution

`--Xplugin-rocksdb-high-spec-enabled` is an early access option.

:::

### Check RocksDB max open files

RocksDB max open files limits how many database files Besu keeps open at once.
For each open file, Besu keeps the file's index and filter blocks in native memory, outside the
Java heap.
On Mainnet, this is about 1.2 MB per open file.
A lower value uses less memory, but makes block import slower, because Besu reopens database files
more often.

If you don't set `--Xplugin-rocksdb-max-open-files`, Besu derives the value from the total memory
of the machine or container, minus the maximum Java heap size, the RocksDB block caches, and a
12 GB reserve for a consensus client and other processes.
Besu keeps the derived value between 1,024 and 16,384.
On a machine with 16 GB RAM, the derived value is 1,024.

The startup log shows the value and how Besu derived it.
For example, on a machine with 32 GB RAM and an 8 GB maximum heap size:

```text
RocksDB max open files: 9200 (derived)
  32.00 GB memory - 8.00 GB max heap - 0.50 GB caches - 12.00 GB reserve
```

To override the derived value, set `--Xplugin-rocksdb-max-open-files`:

- Set a lower value if your consensus client uses more than about 8 GB of memory on the same
  machine, to leave room for the consensus client.
- Set a higher value if Besu runs alone on the machine.
  A Mainnet Bonsai database has about 7,500 to 8,000 files, and a value above the number of files
  in your database doesn't improve performance.

<Tabs>
<TabItem value="Command line example" default>

```bash
besu --Xplugin-rocksdb-max-open-files=6500
```

</TabItem>
<TabItem value="Configuration file example">

```toml
Xplugin-rocksdb-max-open-files="6500"
```

</TabItem>
</Tabs>

When you set the option, the startup log shows `(set)` instead of `(derived)`:

```text
RocksDB max open files: 6500 (set)
```

:::caution

`--Xplugin-rocksdb-max-open-files` is an early access option, and how Besu derives the value might
change.

:::

## Check the glibc version on ARM64

If you're running on ARM64, make sure the glibc version is greater than 2.29.
If not, Besu uses a Java implementation instead of the native one for some precompiled contracts,
which results in lower performance.

On Ubuntu, run `ldd --version`.
See [the methods for other environments](https://dev.to/0xbf/how-to-get-glibc-version-c-lang-26he).

## Check for other processes on the machine

Pay attention to what processes are running on the same machine/VM as Besu.
Java applications, with default settings, are designed to run alone on the machine.
You can run your consensus client on the same machine, but this adds overhead on Besu, and vice
versa (on CPU cache misses, CPU scheduler latency, I/O, etc.).
