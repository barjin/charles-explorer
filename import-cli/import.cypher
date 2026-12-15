STORAGE MODE IN_MEMORY_ANALYTICAL;
MATCH (n) DETACH DELETE n;
DROP INDEX ON :`person`(`PERSON_ID`);
DROP INDEX ON :`publication`(`PUBLICATION_ID`);

CREATE INDEX ON :`person`(`PERSON_ID`);

LOAD CSV FROM '/tmp/csv/MEMGRAPH_Person.csv' WITH HEADER IGNORE BAD AS row
  CREATE (:`person` {
    `PERSON_ID`: CASE row.`PERSON_ID` WHEN "" THEN null ELSE row.`PERSON_ID` END,
    `PERSON_NAME`: CASE row.`PERSON_NAME` WHEN "" THEN null ELSE row.`PERSON_NAME` END
  });

CREATE INDEX ON :`publication`(`PUBLICATION_ID`);

LOAD CSV FROM '/tmp/csv/MEMGRAPH_Publication.csv' WITH HEADER IGNORE BAD AS row
  CREATE (:`publication` {
    `PUBLICATION_ID`: CASE row.`PUBLICATION_ID` WHEN "" THEN null ELSE row.`PUBLICATION_ID` END,
    `TITLE`: CASE row.`PUBLICATION_TITLE` WHEN "" THEN null ELSE row.`PUBLICATION_TITLE` END
  });

LOAD CSV FROM '/tmp/csv/PSQL__PersonToPublication.csv' WITH HEADER IGNORE BAD AS row
  MATCH (n:`person` {
    `PERSON_ID`: CASE row.`A` WHEN "" THEN null ELSE row.`A` END
  })
  MATCH (m:`publication` {
    `PUBLICATION_ID`: CASE row.`B` WHEN "" THEN null ELSE row.`B` END
  })
  CREATE (n)-[:`author`]->(m);

CREATE SNAPSHOT;
