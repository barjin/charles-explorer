CREATE CONSTRAINT ON (n:`person`) ASSERT n.`PERSON_ID` IS UNIQUE;
CREATE INDEX ON :`person`(`PERSON_ID`);

LOAD CSV FROM '/app/packages/database-scripts/person.csv' WITH HEADER IGNORE BAD AS row
  CREATE (:`person` {
    `PERSON_ID`: CASE row.`PERSON_ID` WHEN "" THEN null ELSE row.`PERSON_ID` END,
    `PERSON_NAME`: CASE row.`PERSON_NAME` WHEN "" THEN null ELSE row.`PERSON_NAME` END
  });



CREATE CONSTRAINT ON (n:`publication`) ASSERT n.`PUBLICATION_ID` IS UNIQUE;
CREATE INDEX ON :`publication`(`PUBLICATION_ID`);

LOAD CSV FROM '/app/packages/database-scripts/publication.csv' WITH HEADER IGNORE BAD AS row
  CREATE (:`publication` {
    `PUBLICATION_ID`: CASE row.`PUBLICATION_ID` WHEN "" THEN null ELSE row.`PUBLICATION_ID` END,
    `PUB_YEAR`: toInteger(row.`PUB_YEAR`),
    `TITLE`: CASE row.`TITLE` WHEN "" THEN null ELSE row.`TITLE` END
  });



LOAD CSV FROM '/app/packages/database-scripts/relations.csv' WITH HEADER IGNORE BAD AS row
  MATCH (n:`person` {
    `PERSON_ID`: CASE row.`PERSON_ID` WHEN "" THEN null ELSE row.`PERSON_ID` END
  })
  MATCH (m:`publication` {
    `PUBLICATION_ID`: CASE row.`PUBLICATION_ID` WHEN "" THEN null ELSE row.`PUBLICATION_ID` END
  })
  CREATE (n)-[:`author`]->(m);
