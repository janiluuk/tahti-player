# Image renditions: deploy and drain watch

**Status:** blocked

Slice 15 of [next-40.md](next-40.md). Kind: ops. Parent: [server-image-renditions.md](server-image-renditions.md).

Merge and deploy the tahti-org branch, then watch `light-daily` drain `remaining` to 0.

## Scope

- [ ] Needs the tahti-org branch pushed, merged and deployed.
- [ ] Watch the first runs and confirm `remaining` reaches 0.

## Done when

`remaining` is 0 in the job log.
