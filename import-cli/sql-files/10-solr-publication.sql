create index if not exists idx_publication_id on PSQL_Publication(id);
create index if not exists idx_publication_name_id on PSQL__PublicationNames(A);
create index if not exists idx_publication_name_text_id on PSQL__PublicationNames(B);
create index if not exists idx_publication_keyword_id on PSQL__PublicationKeywords(A);
create index if not exists idx_publication_keyword_text_id on PSQL__PublicationKeywords(B);
create index if not exists idx_publication_abstract_id on PSQL__PublicationAbstract(A);
create index if not exists idx_publication_abstract_text_id on PSQL__PublicationAbstract(B);

DROP TABLE IF EXISTS SOLR_Publication;

CREATE TEMP TABLE T_PUBLICATION_CS_NAMES AS
SELECT A as id, value as lvl0_cs FROM 
	PSQL__PublicationNames inner join
	(SELECT * from PSQL_Text WHERE lang = 'cs') as PSQL_Text on PSQL__PublicationNames.B = PSQL_Text.id;
	
CREATE TEMP TABLE T_PUBLICATION_EN_NAMES AS
SELECT A as id, value as lvl0_en FROM 
	PSQL__PublicationNames inner join
	(SELECT * from PSQL_Text WHERE lang = 'en') as PSQL_Text on PSQL__PublicationNames.B = PSQL_Text.id;
	
CREATE TEMP TABLE T_PUBLICATION_CS_KEYWORDS AS
SELECT A as id, value as lvl1_cs FROM 
	PSQL__PublicationKeywords inner join
	(SELECT * from PSQL_Text WHERE lang = 'cs') as PSQL_Text on PSQL__PublicationKeywords.B = PSQL_Text.id;
	
CREATE TEMP TABLE T_PUBLICATION_EN_KEYWORDS AS
SELECT A as id, value as lvl1_en FROM 
	PSQL__PublicationKeywords inner join
	(SELECT * from PSQL_Text WHERE lang = 'en') as PSQL_Text on PSQL__PublicationKeywords.B = PSQL_Text.id;
	
CREATE TEMP TABLE T_PUBLICATION_CS_ABSTRACT AS
SELECT A as id, value as lvl2_cs FROM 
	PSQL__PublicationAbstract inner join
	(SELECT * from PSQL_Text WHERE lang = 'cs') as PSQL_Text on PSQL__PublicationAbstract.B = PSQL_Text.id;
	
CREATE TEMP TABLE T_PUBLICATION_EN_ABSTRACT AS
SELECT A as id, value as lvl2_en FROM 
	PSQL__PublicationAbstract inner join
	(SELECT * from PSQL_Text WHERE lang = 'en') as PSQL_Text on PSQL__PublicationAbstract.B = PSQL_Text.id;

-- publication table!
CREATE TABLE SOLR_Publication as
SELECT PSQL_Publication.id as id, lvl0_cs, lvl0_en, lvl1_en, lvl1_cs, lvl2_cs, lvl2_en FROM (
    (select id from PSQL_Publication) as PSQL_Publication LEFT JOIN
    T_PUBLICATION_CS_NAMES ON PSQL_Publication.id = T_PUBLICATION_CS_NAMES.id
    LEFT JOIN
    T_PUBLICATION_EN_NAMES ON PSQL_Publication.id = T_PUBLICATION_EN_NAMES.id
    LEFT JOIN
    T_PUBLICATION_CS_KEYWORDS ON PSQL_Publication.id = T_PUBLICATION_CS_KEYWORDS.id
	LEFT JOIN
    T_PUBLICATION_EN_KEYWORDS ON PSQL_Publication.id = T_PUBLICATION_EN_KEYWORDS.id
	LEFT JOIN
    T_PUBLICATION_EN_ABSTRACT ON PSQL_Publication.id = T_PUBLICATION_EN_ABSTRACT.id
	LEFT JOIN
    T_PUBLICATION_CS_ABSTRACT ON PSQL_Publication.id = T_PUBLICATION_CS_ABSTRACT.id
);

drop index idx_publication_id;
drop index idx_publication_name_id;
drop index idx_publication_name_text_id;
drop index idx_publication_keyword_id;
drop index idx_publication_keyword_text_id;
drop index idx_publication_abstract_id;
drop index idx_publication_abstract_text_id;
