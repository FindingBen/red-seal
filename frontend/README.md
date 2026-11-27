# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

## Live class collaboration

Set `VITE_HOCUSPOCUS_URL` to the Hocuspocus WebSocket URL (`ws://` locally or
`wss://` in production). The frontend's `createClassHocuspocusProvider(classId)`
connects to the `class:<uuid>` document using the signed-in user's access token.
Use the returned provider's `document` with the collaborative editor and call
`destroy()` when leaving the class page.

Empty class notebooks use live collaboration. Existing REST-saved pages remain
on the legacy editor and are not migrated into Yjs by the frontend.

Do not put the Django collaboration service key in a `VITE_` variable. The
service key belongs only in the Node server environment.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
