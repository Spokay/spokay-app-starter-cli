import fs from 'fs';
import path from 'path';

/**
 * The GitHub Actions workflow of a fullstack project: one image per part, built from
 * `frontend/` and `backend/` and pushed to the private registry as `<repo>-frontend` /
 * `<repo>-backend`
 * when a `vX.Y.Z` tag is pushed.
 *
 * GitHub only reads workflows from the repository root, so the per-template
 * `release.yml` files cannot work inside the subdirectories; this one replaces them.
 * Plain strings rather than a template literal, because `${{ }}` is GitHub syntax.
 */
const FULLSTACK_RELEASE_WORKFLOW = [
  'name: Release',
  '# Publie une image par partie sur le registre privé quand on pousse un tag vX.Y.Z :',
  '#   registry.spokayhub.top/<repo>-frontend:X.Y.Z et registry.spokayhub.top/<repo>-backend:X.Y.Z',
  '# Secrets du dépôt GitHub requis : REGISTRY_USERNAME et REGISTRY_PASSWORD.',
  'on:',
  '  push:',
  "    tags: ['v*']",
  'permissions:',
  '  contents: read',
  'env:',
  '  REGISTRY: registry.spokayhub.top',
  'jobs:',
  '  image:',
  '    runs-on: ubuntu-latest',
  '    strategy:',
  '      matrix:',
  '        part: [frontend, backend]',
  '    steps:',
  '      - uses: actions/checkout@v4',
  '      - uses: docker/setup-buildx-action@v3',
  '      - uses: docker/login-action@v3',
  '        with:',
  '          registry: ${{ env.REGISTRY }}',
  '          username: ${{ secrets.REGISTRY_USERNAME }}',
  '          password: ${{ secrets.REGISTRY_PASSWORD }}',
  '      - id: meta',
  '        uses: docker/metadata-action@v5',
  '        with:',
  '          images: ${{ env.REGISTRY }}/${{ github.event.repository.name }}-${{ matrix.part }}',
  '          tags: |',
  '            type=semver,pattern={{version}}',
  '            type=semver,pattern={{major}}.{{minor}}',
  '      - uses: docker/build-push-action@v6',
  '        with:',
  '          context: ${{ matrix.part }}',
  '          push: true',
  '          tags: ${{ steps.meta.outputs.tags }}',
  '          labels: ${{ steps.meta.outputs.labels }}',
  '          cache-from: type=gha,scope=${{ matrix.part }}',
  '          cache-to: type=gha,mode=max,scope=${{ matrix.part }}',
  '',
].join('\n');

/** Write the root release workflow and drop the per-part ones GitHub would ignore. */
function writeFullstackReleaseWorkflow(root: string): void {
  for (const part of ['frontend', 'backend']) {
    fs.rmSync(path.join(root, part, '.github/workflows/release.yml'), { force: true });
  }
  const workflows = path.join(root, '.github/workflows');
  fs.mkdirSync(workflows, { recursive: true });
  fs.writeFileSync(path.join(workflows, 'release.yml'), FULLSTACK_RELEASE_WORKFLOW);
}

export { FULLSTACK_RELEASE_WORKFLOW, writeFullstackReleaseWorkflow };
