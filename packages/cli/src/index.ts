import { Command, Option, runExit } from 'clipanion';
import { $, path } from 'zx';

const REPO_ROOT = path.join(__dirname, '..', '..', '..');

console.log('REPO_ROOT', REPO_ROOT);

const loadEnvironment = () => {
    const envVars = {
        SOLR_URL: `http://localhost:8983`,
        NANOKER_URL: `http://localhost:8547`,
        DATABASE_URL: `postgresql://postgres:${process.env.POSTGRES_PASSWORD}@localhost:5432/charles_explorer_db?schema=public`,
        MEMGRAPH_URL: `bolt://localhost:7687`,
    };

    // Load the environment variables into process.env
    Object.entries(envVars).forEach(([key, value]) => {
        process.env[key] ??= value;
    });

    return envVars;
};

class Sync extends Command {
    static paths = [['sync']];

    async initializeSolr() {
        const cores = ['person', 'publication', 'programme', 'class'];

        const { Solr } = await import('@charles-explorer/solr-client');
        const solr = new Solr(process.env.SOLR_URL ?? 'http://localhost:8983');

        const configDataPath = path.join(REPO_ROOT, 'solr-data', 'data', 'configsets');
        const solrDataPath = '/var/solr/data/configsets';

        // Copy the folder inside the docker container
        await $`docker cp ${configDataPath}/. charles-explorer-solr-1:${solrDataPath}`;
        console.log('Solr data folder copied successfully into the docker container.');

        await Promise.all(
            cores.map((coreName) => solr.getCollection(coreName).createIfNotExists())
        );
        console.log('Solr cores initialized successfully.');
    }

    async initializePrisma() {
        const prismaProcess = $`yarn workspace @charles-explorer/prisma migrate`;
        prismaProcess.stdout.pipe(process.stdout);
        prismaProcess.stderr.pipe(process.stderr);
        await prismaProcess;
    }

    async execute() {
        try {
            loadEnvironment();

            await this.initializeSolr();
            await this.initializePrisma();
        } catch (error) {
            console.error('An error occurred while loading the environment variables:', error.message);
        }
    }
}

class Deploy extends Command {
    static paths = [['deploy']];

    async execute() {
        try {
            console.log('Stopping the web service...');
            await $`docker compose stop web`;

            console.log('Starting the web service...');
            await $`docker compose up -d web --build`;

            console.log('Web service deployed successfully.');
        } catch (error) {
            console.error('An error occurred while trying to deploy the web service:', error.message);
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

            loadEnvironment();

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
            const dockerUp = $`docker compose --profile=live-app up -d`;
            dockerUp.stdout.pipe(process.stdout);
            dockerUp.stderr.pipe(process.stderr);

            await dockerUp;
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
