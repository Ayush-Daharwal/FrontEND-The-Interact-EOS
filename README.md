# The Interact EOS newsletter frontend

## Netlify deployment

The Netlify site in this repository is the `User-Interaction` app. The root `netlify.toml` sets `User-Interaction` as the build base, publishes its `public` directory, and deploys its `netlify/functions`. The `ai-news-aggregator` submodule is separate from this frontend; Netlify needs a valid GitHub submodule mapping to check out the parent repository.

Use **Configure manually** in Netlify. Leave the Base directory blank in the UI because it is set in the root `netlify.toml`; leave the build command blank. The publish and functions directories are configured there too.

Import `User-Interaction/.env.netlify` into the Netlify site after replacing its placeholders. Do not commit that file. Required for signup are `GOOGLE_CLIENT_ID`, `BREVO_API_KEY`, `BREVO_LIST_ID`, and `SENDER_EMAIL`. `SENDER_NAME` is optional; `WEBHOOK_SECRET` is for the Brevo unsubscribe webhook. `GITHUB_TOKEN` and `GITHUB_REPO` are optional and should only be set when a `send-latest.yml` workflow is configured.

This Netlify deployment includes the signup functions, but not the daily newsletter pipeline. The pipeline is configured separately through GitHub Actions. The `User-Interaction` signup function does not use `DATABASE_URL`; configure that for the pipeline where required.
