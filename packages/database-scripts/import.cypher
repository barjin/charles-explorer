STORAGE MODE IN_MEMORY_ANALYTICAL;

CREATE CONSTRAINT ON (n:`person`) ASSERT n.`PERSON_ID` IS UNIQUE;
CREATE INDEX ON :`person`(`PERSON_ID`);

LOAD CSV FROM '/app/sql/csv/MEMGRAPH_Person.csv' WITH HEADER IGNORE BAD AS row
  CREATE (:`person` {
    `PERSON_ID`: CASE row.`PERSON_ID` WHEN "" THEN null ELSE row.`PERSON_ID` END,
    `PERSON_NAME`: CASE row.`PERSON_NAME` WHEN "" THEN null ELSE row.`PERSON_NAME` END
  });

CREATE CONSTRAINT ON (n:`publication`) ASSERT n.`PUBLICATION_ID` IS UNIQUE;
CREATE INDEX ON :`publication`(`PUBLICATION_ID`);

LOAD CSV FROM '/app/sql/csv/MEMGRAPH_Publication.csv' WITH HEADER IGNORE BAD AS row
  CREATE (:`publication` {
    `PUBLICATION_ID`: CASE row.`PUBLICATION_ID` WHEN "" THEN null ELSE row.`PUBLICATION_ID` END,
    `TITLE`: CASE row.`PUBLICATION_TITLE` WHEN "" THEN null ELSE row.`PUBLICATION_TITLE` END
  });

LOAD CSV FROM '/app/sql/csv/PSQL__PersonToPublication.csv' WITH HEADER IGNORE BAD AS row
  MATCH (n:`person` {
    `PERSON_ID`: CASE row.`A` WHEN "" THEN null ELSE row.`A` END
  })
  MATCH (m:`publication` {
    `PUBLICATION_ID`: CASE row.`B` WHEN "" THEN null ELSE row.`B` END
  })
  CREATE (n)-[:`author`]->(m);
