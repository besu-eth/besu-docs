---
description: Troubleshoot poor performance and resource constraints.
sidebar_label: Troubleshoot performance
sidebar_position: 3
---

# Troubleshoot performance

Your hardware, machine environment, and node configuration can affect your node's ability to serve
requests and perform [validator duties](../../concepts/proof-of-stake/index.md), including
[attestation performance](../../concepts/proof-of-stake/attestations.md).

If you notice high resource usage when [monitoring your node](../monitor/index.md), you can
try the following suggestions:

- Disable swapping.
  Besu is an I/O intensive application, especially during sync, enabling swapping hurts Besu's performance.
  You can disable swap at the OS level.
  [This article](https://www.tecmint.com/disable-swap-partition/) provides information on how to
  disable swap (and caveats).
- Use a high performance SSD disk with NVMe, since Besu's performance bottleneck is often slow disk I/O.
- Configure memory and RAM:
  - If you have RAM constraints, use [OpenJ9](../../get-started/system-requirements.md) if you're
    running on `x86_64` Linux architecture to reduce memory usage.
  - Review and change your [Java heap size](../configure-java/manage-memory.md) if necessary.
    5GB is an appropriate limit.
    Higher values may improve sync time, but can be reduced after completing sync.
  - Ensure Besu is using [jemalloc](../../get-started/install/binary-distribution.md).
  - If you have 32GB RAM or more, set the `Xplugin-rocksdb-high-spec-enabled` configuration option
    to `true`.
    Don't use this on RAM machines with 16GB RAM or less if you're running a consensus client on the
    same hardware.
    Besu logs a warning at startup if you use this option with less than 24GB RAM.
    The [performance profiles](../configure-besu/profile.md#performance-profiles) also enable this option.
  - Check the RocksDB max open files value in the startup log.
    For each open database file, Besu keeps the file's index and filter blocks in native memory,
    outside the Java heap.
    On Mainnet, this is about 1.2MB per open file.
    If you don't set `Xplugin-rocksdb-max-open-files`, Besu derives the value from the total memory of the
    machine or container, minus the maximum Java heap size, the RocksDB block caches, and a 12GB reserve
    for a consensus client and other processes.
    The startup log shows how Besu derived the value.
    For example, on a machine with 32GB RAM and an 8GB maximum heap size:

    ```text
    RocksDB max open files: 9200 (derived)
      32.00 GB memory - 8.00 GB max heap - 0.50 GB caches - 12.00 GB reserve
    ```

    The derived value is between 1024 and 16384.
    You can set `Xplugin-rocksdb-max-open-files` to override it:
    - If your consensus client uses more than about 8GB of memory on the same machine, set a lower
      value to leave room for the consensus client.
    - If Besu runs alone on the machine, you can set a higher value.
      A Mainnet Bonsai database has about 7,500 to 8,000 files, and a value above the number of files
      in your database doesn't improve performance.

    A lower value uses less memory, but makes block import slower, because Besu reopens database files
    more often.
- If you're running on ARM64, make sure the glibc version is greater than 2.29.
  If not, Besu uses a Java implementation instead of the native one for some precompiled contracts,
  which results in lower performance.
  - On Ubuntu, run `ldd --version`.
    See [the methods for other environments](https://dev.to/0xbf/how-to-get-glibc-version-c-lang-26he).
- Pay attention to what processes are running on the same machine/VM as Besu.
  Java applications, with default settings, are designed to run alone on the machine.
  You can run your consensus client on the same machine, but this adds overhead on Besu, and vice
  versa (on CPU cache misses, CPU scheduler latency, IO, etc.).

You should continue to monitor your node after following these suggestions.
