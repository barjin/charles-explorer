import { Command, Option, runExit } from 'clipanion';
import { Solr } from '@charles-explorer/solr-client';
import { $ } from 'zx';

const loadEnvironment = (isDev: boolean) => {
    const envVars = {
        SOLR_URL: `http://${isDev ? 'localhost' : 'solr.charles'}:8983`,
        NANOKER_URL: `http://${isDev ? 'localhost' : 'ker.charles'}:8547`,
        DATABASE_URL: `postgresql://postgres:password@${isDev ? 'localhost' : 'postgres.charles'}:5432/charles_explorer_db?schema=public`,
        MEMGRAPH_URL: `bolt://${isDev ? 'localhost' : 'memgraph.charles'}:7687`,
    };

    // Load the environment variables into process.env
    Object.entries(envVars).forEach(([key, value]) => {
        process.env[key] = value;
    });

    return envVars;
};

class Sync extends Command {
    static paths = [['sync']];

    async initializeSolr() {
        const cores = ['person', 'publication', 'programme', 'class'];

        const solr = new Solr(process.env.SOLR_URL ?? 'http://localhost:8983');

        await Promise.all(
            cores.map((coreName) => solr.getCollection(coreName).createIfNotExists())
        );
        console.log('Solr cores initialized successfully.');
    }

    async execute() {
        try {
            await this.initializeSolr();
        } catch (error) {
            console.error('An error occurred while loading the environment variables:', error.message);
        }
    }
}

class Start extends Command {
    static paths = [['start']];

    // Add the --dev option
    dev = Option.Boolean('--dev', false, {
        description: 'Run in development mode',
    });

    async execute() {
        try {
            // Check if docker compose is installed
            await $`docker compose version`;

            loadEnvironment(this.dev);

            const prismaProcess = $`yarn workspace @charles-explorer/prisma generate`;
            prismaProcess.stdout.pipe(process.stdout);
            prismaProcess.stderr.pipe(process.stderr);
            await prismaProcess;

            if (this.dev) {
                console.log('Running in development mode...');

                // Start docker compose (backend services) in detached mode
                await $`docker compose --profile=dev-app up -d`;

                const webappProcess = $`yarn workspace @charles-explorer/webapp dev`;
                webappProcess.stdout.pipe(process.stdout);
                webappProcess.stderr.pipe(process.stderr);
                await webappProcess;

                return 0;
            }

            // Start docker compose (the live app) in detached mode
            await $`docker compose --profile=live-app up -d`;
        } catch (error) {
            console.error('An error occurred while trying to start the application:', error.message);
        }
    }
}

class Stop extends Command {
    static paths = [['stop']];

    async execute() {
        try {
            await $`docker compose --profile=live-app down`;
            console.log('Application stopped successfully.');
        } catch (error) {
            console.error('An error occurred while trying to stop the application:', error.message);
        }
    }
}

runExit([Start, Stop, Sync]);
