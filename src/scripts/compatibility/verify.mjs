import { execFile, execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { component } from "./app.mjs";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const temporaryRoot = join(repositoryRoot, ".compat-tmp");

const ANGULAR_21 = { angular: "21.2.28", cli: "^21.2.0", typescript: "~5.9.3" };
const ANGULAR_22 = { angular: "22.3.4", cli: "^22.3.0", typescript: "~6.0.0" };

const STYLES = "node_modules/@harjs/angular-ui/dist/styles.css";
const INDEX = '<!DOCTYPE html><html lang="en"><head><title>compat</title><base href="/" /></head><body><app-root></app-root></body></html>';

const tsconfig = JSON.stringify({
  compilerOptions: {
    target: "ES2022",
    module: "preserve",
    moduleResolution: "bundler",
    lib: ["ES2022", "DOM"],
    strict: true,
    experimentalDecorators: true,
    importHelpers: true,
    skipLibCheck: true,
    types: ["node"],
  },
  angularCompilerOptions: { strictTemplates: true, strictInjectionParameters: true },
  files: ["src/main.ts"],
  include: ["src/**/*.ts"],
});

const dependencies = ({ angular, typescript }, extra = {}) => ({
  "@angular/common": angular,
  "@angular/compiler": angular,
  "@angular/compiler-cli": angular,
  "@angular/core": angular,
  "@angular/forms": angular,
  "@angular/platform-browser": angular,
  "@types/node": "^24.0.0",
  rxjs: "~7.8.0",
  tslib: "^2.8.1",
  typescript,
  ...extra,
});

const angularJson = (builder, options) =>
  JSON.stringify({
    version: 1,
    cli: { analytics: false },
    projects: {
      compat: {
        projectType: "application",
        root: "",
        sourceRoot: "src",
        architect: { build: { builder, options: { tsConfig: "tsconfig.json", styles: [STYLES], ...options } } },
      },
    },
  });

const main = `
import { bootstrapApplication } from "@angular/platform-browser";
import { App } from "./app";

bootstrapApplication(App).catch((error) => console.error(error));
`;

const spa = (versions) => ({
  package: {
    scripts: { build: "ng build" },
    dependencies: dependencies(versions, { "@angular/build": versions.cli, "@angular/cli": versions.cli }),
  },
  files: {
    "angular.json": angularJson("@angular/build:application", { browser: "src/main.ts", index: "src/index.html" }),
    "tsconfig.json": tsconfig,
    "src/index.html": INDEX,
    "src/main.ts": main,
    "src/app.ts": component,
  },
});

const fixtures = {
  "angular-21": spa(ANGULAR_21),
  "angular-22": spa(ANGULAR_22),
  // Sayfa build sırasında prerender edilir; kütüphanenin sunucuda da çalıştığını doğrular.
  "angular-ssr": {
    prerendered: "dist/compat/browser/index.html",
    package: {
      type: "module",
      scripts: { build: "ng build" },
      dependencies: dependencies(ANGULAR_22, {
        "@angular/build": ANGULAR_22.cli,
        "@angular/cli": ANGULAR_22.cli,
        "@angular/platform-server": ANGULAR_22.angular,
        "@angular/router": ANGULAR_22.angular,
        "@angular/ssr": ANGULAR_22.cli,
      }),
    },
    files: {
      "angular.json": angularJson("@angular/build:application", {
        browser: "src/main.ts",
        index: "src/index.html",
        server: "src/main.server.ts",
        outputMode: "static",
      }),
      "tsconfig.json": tsconfig,
      "src/index.html": INDEX,
      "src/app.config.ts": `
import { provideClientHydration } from "@angular/platform-browser";
import { provideRouter } from "@angular/router";

export const appConfig = { providers: [provideRouter([{ path: "", children: [] }]), provideClientHydration()] };
`,
      "src/main.ts": `
import { bootstrapApplication } from "@angular/platform-browser";
import { App } from "./app";
import { appConfig } from "./app.config";

bootstrapApplication(App, appConfig).catch((error) => console.error(error));
`,
      "src/main.server.ts": `
import { mergeApplicationConfig } from "@angular/core";
import { bootstrapApplication, type BootstrapContext } from "@angular/platform-browser";
import { provideServerRendering, RenderMode, withRoutes } from "@angular/ssr";
import { App } from "./app";
import { appConfig } from "./app.config";

const config = mergeApplicationConfig(appConfig, {
  providers: [provideServerRendering(withRoutes([{ path: "**", renderMode: RenderMode.Prerender }]))],
});

export default (context: BootstrapContext) => bootstrapApplication(App, config, context);
`,
      "src/app.ts": component,
    },
  },
  // Webpack kullanan eski Angular projeleri.
  "angular-webpack": {
    package: {
      scripts: { build: "ng build" },
      dependencies: dependencies(ANGULAR_21, {
        "@angular-devkit/build-angular": ANGULAR_21.cli,
        "@angular/cli": ANGULAR_21.cli,
      }),
    },
    files: {
      "angular.json": angularJson("@angular-devkit/build-angular:browser", {
        main: "src/main.ts",
        index: "src/index.html",
        outputPath: "dist/compat",
      }),
      "tsconfig.json": tsconfig,
      "src/index.html": INDEX,
      "src/main.ts": main,
      "src/app.ts": component,
    },
  },
  // Angular'ı Vite ile derleyen projeler (Analog'un Vite eklentisi).
  analog: {
    package: {
      type: "module",
      scripts: { build: "vite build" },
      dependencies: dependencies(ANGULAR_21, {
        "@analogjs/vite-plugin-angular": "3.2.1",
        "@angular/build": ANGULAR_21.cli,
        vite: "7.3.8",
      }),
    },
    files: {
      "vite.config.js": `
import angular from "@analogjs/vite-plugin-angular";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [angular({ tsconfig: "tsconfig.json" })] });
`,
      "tsconfig.json": tsconfig,
      "tsconfig.app.json": tsconfig,
      "index.html": '<!DOCTYPE html><html lang="en"><body><app-root></app-root><script type="module" src="/src/main.ts"></script></body></html>',
      "src/main.ts": `import "@harjs/angular-ui/styles.css";\n${main}`,
      "src/app.ts": component,
    },
  },
};

function run(command, args, cwd = repositoryRoot, capture = false) {
  return execFileSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: capture ? ["ignore", "pipe", "inherit"] : "inherit",
  });
}

function writeFixture(name, fixture, packageTarball) {
  const fixtureRoot = join(temporaryRoot, name);
  const packageJson = {
    name: `compat-${name}`,
    version: "0.0.0",
    private: true,
    ...fixture.package,
    dependencies: {
      ...fixture.package.dependencies,
      "@harjs/angular-ui": `file:${packageTarball}`,
    },
  };

  mkdirSync(fixtureRoot, { recursive: true });
  writeFileSync(join(fixtureRoot, "package.json"), `${JSON.stringify(packageJson, null, 2)}\n`);

  for (const [path, content] of Object.entries(fixture.files)) {
    const outputPath = join(fixtureRoot, path);
    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, content.trimStart());
  }

  return fixtureRoot;
}

async function verify(target, packageTarball) {
  const fixtureRoot = writeFixture(target, fixtures[target], packageTarball);
  const options = {
    cwd: fixtureRoot,
    env: { ...process.env, NG_CLI_ANALYTICS: "false" },
    maxBuffer: 64 * 1024 * 1024,
  };

  for (const args of [["install", "--no-package-lock", "--legacy-peer-deps", "--no-audit", "--no-fund"], ["run", "build"]]) {
    try {
      const { stdout } = await promisify(execFile)("npm", args, options);
      console.log(`\n[${target}] npm ${args[0]}\n${stdout}`);
    } catch (error) {
      throw new Error(`\n[${target}] npm ${args[0]} failed\n${error.stdout ?? ""}${error.stderr ?? error}`);
    }
  }

  // Derleme geçse de sayfa boş üretilmiş olabilir
  const { prerendered } = fixtures[target];
  if (prerendered && !readFileSync(join(fixtureRoot, prerendered), "utf8").includes("har-button")) {
    throw new Error(`${target}: ${prerendered} does not contain the rendered components`);
  }
}

const requested = process.argv.slice(2);
const targets = requested.length > 0 ? requested : Object.keys(fixtures);
const unknown = targets.filter((target) => !fixtures[target]);

if (unknown.length > 0) {
  throw new Error(`Unknown compatibility target(s): ${unknown.join(", ")}`);
}

rmSync(temporaryRoot, { recursive: true, force: true });
mkdirSync(temporaryRoot, { recursive: true });

try {
  run("npm", ["run", "build"]);
  const packResult = JSON.parse(
    run("npm", ["pack", "--json", "--pack-destination", temporaryRoot], repositoryRoot, true),
  );
  const packageTarball = join(temporaryRoot, packResult[0].filename);

  // Hedefler birbirinden bağımsızdır; hepsi istenince aynı anda denenir
  const results = await Promise.allSettled(targets.map((target) => verify(target, packageTarball)));
  const failed = targets.filter((_, index) => results[index].status === "rejected");
  results.forEach((result) => {
    if (result.status === "rejected") console.error(result.reason.message);
  });
  if (failed.length > 0) throw new Error(`Failed: ${failed.join(", ")}`);

  console.log(`\nVerified: ${targets.join(", ")}`);
} finally {
  rmSync(temporaryRoot, { recursive: true, force: true });
}
