## CompoundHabits
App designed to make habit tracking easy, using just natural language.


## Minimal rebuild

The next version centers on one daily action. Write what you did or tap Done on a habit, then see progress against your weekly or monthly target. Manual tracking is planned to stay free and ad-free. Premium AI will help design habits, interpret entries and suggest optional systems, starting with seven days of access at signup.

- [Product specification](docs/minimal-rebuild/product-spec.md) covers the intended experience, rewards, reflections and AI access.
- [Source audit and execution plan](docs/minimal-rebuild/execution-plan.md) maps existing routes, components and tables to changes, dependencies and release checks.
- [Implementation backlog](docs/minimal-rebuild/github-issues.md) contains the ten issue descriptions and acceptance checks. [GitHub Issues](https://github.com/lethabomaepa11/compoundhabits/issues) tracks published work.

The rebuild will stay in one SvelteKit application. Its first slice extracts the existing transactional save behind a use-case class and owner-scoped repository interfaces. Domain objects will own target and progress rules, Postgres adapters will own SQL, and routes will handle authentication, input validation and HTTP responses. Each subsequent slice adds a usable feature and its tests.

## Developing

Once you've cloned the project on your machine and installed dependencies with  `pnpm install`, start a development server:

```sh
pnpm dev

# or start the server and open the app in a new browser tab
pnpm dev -- --open
```

## Building

To create a production version of your app:

```sh
pnpm build
```

You can preview the production build with `pnpm preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.