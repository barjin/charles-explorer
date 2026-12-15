CREATE INDEX IF NOT EXISTS idx_text_id ON PSQL_Text(id);
CREATE INDEX IF NOT EXISTS idx_text_lang ON PSQL_Text(lang);
CREATE INDEX IF NOT EXISTS idx_personnames_b ON PSQL__PersonNames(B);
CREATE INDEX IF NOT EXISTS idx_publicationnames_b ON PSQL__PublicationNames(B);

ANALYZE;

CREATE TABLE MEMGRAPH_Person as
SELECT A as PERSON_ID, value as PERSON_NAME
FROM PSQL__PersonNames INNER JOIN PSQL_Text on B = PSQL_Text.id;

CREATE TABLE MEMGRAPH_Publication as
SELECT A as PUBLICATION_ID, value as PUBLICATION_TITLE 
FROM PSQL__PublicationNames INNER JOIN PSQL_Text on B = PSQL_Text.id WHERE PSQL_Text.lang = 'en';
