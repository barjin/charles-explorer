import * as fs from 'fs';
import * as path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { spawnSync } from 'child_process';
import csvParser from 'csv-parser';

if (process.env.DOCKER !== '1') {
    console.error("This script is not meant to be run outside of Docker. Use `docker compose up cli` instead. Exiting...");
    process.exit(1);
}

function sshTunnel({ url, password }) {
    return (command) => spawnSync(
        'sshpass',
        ['-p', password, 'ssh', '-o', 'StrictHostKeyChecking=no', url, command],
        {
            stdio: ['inherit', 'inherit', 'inherit'],
        }
    );
}

function scpTunnel({ url, password }) {
    return ({ source, destination }) => spawnSync(
        'sshpass',
        ['-v', '-p', password, 'scp', '-o', 'StrictHostKeyChecking=no', '-r', source, `${url}:${destination}`],
        {
            stdio: ['inherit', 'inherit', 'inherit'],
        }
    );
}

// Paths
const originalDbPath = path.resolve(import.meta.dirname, 'explorer.db');
const dbPath = path.resolve(import.meta.dirname, 'explorer.working.db');
const csvOutputDir = path.join(import.meta.dirname, 'csv');
const sqlFilesDir = path.join(import.meta.dirname, 'sql-files');

// Opened in main(), after explorer.db is copied to dbPath
let db;

async function listAllTables() {
    return db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name);
}

// The imports below replace the live data, so stop if any of their source tables came out empty
async function assertImportTablesNotEmpty() {
    const tableNames = (await listAllTables()).filter(name => name.trim().startsWith('PSQL_') || name.trim().startsWith('SOLR_') || name.trim().startsWith('MEMGRAPH_'));
    const emptyTables = tableNames.filter(name => db.prepare(`SELECT 1 FROM "${name}" LIMIT 1`).get() === undefined);

    if (emptyTables.length > 0) {
        throw new Error(`Refusing to import, these tables are empty: ${emptyTables.join(', ')}`);
    }
}

async function initializeDBSchema() {
    [
        'yarn --immutable',
        'npm run migrate'
    ].forEach(cmd => {
        spawnSync(cmd, {
            cwd: '/app/packages/prisma',
            shell: true,
            stdio: ['inherit', 'inherit', 'inherit'],
        });
    });
}

// Function to execute SQL commands from files
async function executeSqlFiles() {
    const sqlFiles = fs.readdirSync(sqlFilesDir).sort((a, b) => a.localeCompare(b));

    for (let i = 0; i < sqlFiles.length; i++) {
        const file = path.join(sqlFilesDir, sqlFiles[i]);
        console.log(`Executing SQL from file ${file} (${i + 1}/${sqlFiles.length})...`);

        const pragmas = 'pragma journal_mode = WAL; pragma synchronous = 0; PRAGMA page_size = 65536; PRAGMA cache_size = -60000; PRAGMA mmap_size = 16000000000; pragma journal_mode = off;\n';
        const sqlContent = `${pragmas}BEGIN;\n${fs.readFileSync(file, 'utf-8')}\nEND;`;

        const sqlProcess = spawnSync('time', ['sqlite3', '-bail', dbPath], {
            input: sqlContent,
            stdio: ['pipe', 'ignore', 'inherit'],
        });

        if (sqlProcess.error || sqlProcess.status !== 0) {
            const error = sqlProcess.error ?? new Error(`sqlite3 exited with status ${sqlProcess.status}`);
            console.error(`Error executing SQL from file ${file}:`, error.message);
            throw error;
        }
    }
}

// Function to export tables to CSV in chunks
async function exportTablesToCsv() {
    const tableNames = (await listAllTables()).filter(name => name.trim().startsWith('PSQL_') || name.trim().startsWith('SOLR_') || name.trim().startsWith('MEMGRAPH_'));

    if (!fs.existsSync(csvOutputDir)) {
        fs.mkdirSync(csvOutputDir, { recursive: true });
    }

    for (let i = 0; i < tableNames.length; i++) {
        const table = tableNames[i].trim();
        const csvFileName = path.join(csvOutputDir, table + '.csv');
        // delete the file if it exists
        if (fs.existsSync(csvFileName)) {
            fs.unlinkSync(csvFileName);
        }

        spawnSync('time', ['sqlite3', dbPath, `-csv`, `-header`, `-cmd`, `.mode csv`, `-cmd`, `.separator ,`, `-cmd`, `.output ${csvFileName}`, `SELECT * FROM "${table}";`], {
            stdio: ['ignore', 'inherit', 'inherit'],
        });

        console.log(`Table ${table} fully exported to ${csvFileName} (${i + 1}/${tableNames.length})`);
    }
}

async function importTablesToPostgres() {
    const $scp = scpTunnel({
        url: 'root@postgres.charles',
        password: 'password',
    });
    const $$ = sshTunnel({
        url: 'root@postgres.charles',
        password: 'password',
    });

    $$('mkdir -p /tmp/csv');

    fs.readdirSync(csvOutputDir)
        .filter(file => file.startsWith('PSQL'))
        .forEach(file => {
            console.log(`Copying ${file} to /tmp/csv/${file} on postgres.charles...`);
            $scp({
                source: path.join(csvOutputDir, file),
                destination: path.join('/tmp/csv', file),
            });
        });

    $$('psql -U postgres -d charles_explorer_db -c "SET session_replication_role = \'replica\'"');

    const sqliteTableNames = (await listAllTables())
        .filter(name => name.trim().startsWith('PSQL_'));

    for (const tableName of sqliteTableNames) {
        const fileName = path.join(csvOutputDir, `${tableName}.csv`);
        const postgresTableName = tableName.slice(5); // Remove the PSQL_ prefix
        const columns = fs.openSync(fileName, 'r');

        const buffer = Buffer.alloc(1024);
        fs.readSync(columns, buffer, 0, buffer.length, 0);
        const firstLine = buffer.toString().split('\n', 1)[0];
        fs.closeSync(columns);
        const columnNames = firstLine.split(',').map(col => col.trim()).map(col => `"${col}"`).join(', ');

        $$(`psql -U postgres -d charles_explorer_db -c "TRUNCATE TABLE \\"${postgresTableName}\\" CASCADE;"`);

        console.log(`psql -U postgres -d charles_explorer_db -c "COPY \\"${postgresTableName}\\" (${columnNames.replaceAll('"', '\\"')}) FROM '/tmp/csv/${tableName}.csv' DELIMITER ',' CSV HEADER;"`);
        $$(`psql -U postgres -d charles_explorer_db -c "COPY \\"${postgresTableName}\\" (${columnNames.replaceAll('"', '\\"')}) FROM '/tmp/csv/${tableName}.csv' DELIMITER ',' CSV HEADER;"`);

        console.log(`Imported ${fileName} to PostgreSQL`);
    }

    console.log('All CSV files imported to PostgreSQL successfully.');

    $$('rm -rf /tmp/csv');
    $$('psql -U postgres -d charles_explorer_db -c "SET session_replication_role = \'origin\'"');
    $$('psql -U postgres -d charles_explorer_db -c "VACUUM ANALYZE;"');
}

async function importTablesToSolr() {
    const tableNames = (await listAllTables()).filter(name => name.trim().startsWith('SOLR_'));

    const $cp = scpTunnel({
        url: 'root@solr.charles',
        password: 'password',
    });

    $cp({
        source: '/app/solr-configsets',
        destination: '/var/solr/data/configsets',
    });

    const status = await fetch('http://solr.charles:8983/solr/admin/cores?action=status').then(res => res.json());
    const existingCores = Object.keys(status.status).map(core => core.toUpperCase());

    for (const tableName of tableNames) {
        const fileName = path.join(csvOutputDir, `${tableName}.csv`);
        const solrCoreName = tableName.slice(5); // Remove the SOLR_ prefix

        if (!existingCores.includes(solrCoreName.toLowerCase())) {
            await createSolrCore(solrCoreName);
        }

        const records = [];
        let recordCount = 0;

        console.log(`Deleting existing records in Solr core ${solrCoreName}...`);
        await fetch(`http://solr.charles:8983/solr/${solrCoreName.toLowerCase()}/update?commit=true`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ delete: { query: "*:*" } }),
        }).catch((err) => {
            console.error('Error sending delete query to Solr:', err.message);
        });

        await new Promise((resolve, reject) => {
            fs.createReadStream(fileName)
                .pipe(csvParser())
                .on('data', async (row) => {
                    records.push(row);
                    recordCount++;

                    if (records.length === 10000) {
                        const batch = records.splice(0, 10000);
                        await uploadBatchToSolr(solrCoreName, batch, records);
                    }
                })
                .on('end', async () => {
                    if (records.length > 0) {
                        await uploadBatchToSolr(solrCoreName, records, [], true);
                    }
                    resolve();
                })
                .on('error', (err) => {
                    console.error('Error reading CSV file:', err.message);
                    reject(err);
                });
        });

        console.log(`Imported ${fileName} to Solr`);
    }

    console.log('All CSV files imported to Solr successfully.');

    async function uploadBatchToSolr(solrCoreName, batch, records, commit = false) {
        const commitQueryParam = commit ? '?commit=true' : '';
        await fetch(`http://solr.charles:8983/solr/${solrCoreName.toLowerCase()}/update${commitQueryParam}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(batch),
        }).then(async (res) => {
            if (!res.ok) {
                console.error(`Error uploading batch to Solr: ${res.statusText}`);
                console.log(records);
                process.exit(1);
            }
        }).catch((err) => {
            console.error('Error uploading batch to Solr:', err.message);
        });
    }

    async function createSolrCore(solrCoreName) {
        console.log(`Creating Solr core ${solrCoreName}...`);
        await fetch(
            `http://solr.charles:8983/solr/admin/cores?action=CREATE&name=${solrCoreName.toLowerCase()}&configSet=sharedConfig`,
            {
                method: 'POST',
            }).catch((err) => {
                console.error('Error creating Solr core:', err.message);
            });
        console.log(`Solr core ${solrCoreName} created.`);
    }
}

async function importTablesToMemgraph() {
    const $scp = scpTunnel({
        url: 'root@memgraph.charles',
        password: 'password',
    });
    const $$ = sshTunnel({
        url: 'root@memgraph.charles',
        password: 'password',
    });

    $$('mkdir -p /tmp/csv');

    [
        'MEMGRAPH_Person.csv',
        'MEMGRAPH_Publication.csv',
        'PSQL__PersonToPublication.csv',
    ]
        .forEach(file => {
            console.log(`Copying ${file} to /tmp/csv/${file} on memgraph.charles...`);
            $scp({
                source: path.join(csvOutputDir, file),
                destination: path.join('/tmp/csv', file),
            });
        });

    console.log(`Copying import.cypher to /tmp/csv/import.cypher on memgraph.charles...`);
    $scp({
        source: path.join(import.meta.dirname, 'import.cypher'),
        destination: path.join('/tmp/csv', 'import.cypher'),
    });

    $$('bash -c "cat /tmp/csv/import.cypher | mgconsole"');
}

// Main function
async function main() {
    try {
        fs.copyFileSync(originalDbPath, dbPath);
        db = new DatabaseSync(dbPath);
        await initializeDBSchema();
        await executeSqlFiles();
        await assertImportTablesNotEmpty();
        await exportTablesToCsv();
        await importTablesToPostgres();
        await importTablesToSolr();
        await importTablesToMemgraph();
    } catch (err) {
        console.error(err);
    } finally {
        try {
            db?.close();
        } catch (err) {
            console.error(err);
        }
    }
}

main();
