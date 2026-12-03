# Security and trust boundaries

TeImMo runs configured agent CLIs and acceptance commands with the invoking user's permissions. Review project configuration and commands before running an untrusted repository. Proposal validation and snapshot checks are not an operating-system sandbox.

The dashboard binds to loopback, rejects unexpected hosts/origins and exposes allowlisted status fields. Filesystem identity checks are best effort; they do not provide atomic protection against a hostile process with access to the same local account. Do not expose the listener through a public proxy.

The current release is experimental and has no guaranteed security support window. Provider credentials belong in the provider's own login store. `.harness`, caches, local reports and environment files are excluded from source publication.

After a GitHub repository exists, use its private vulnerability reporting feature if the owner has enabled it. Otherwise ask the maintainer for a private reporting channel without publishing exploit details or secrets. No private contact address is configured yet. For ordinary reproducible bugs, open a sanitized issue.
