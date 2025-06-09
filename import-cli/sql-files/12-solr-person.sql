DROP TABLE IF EXISTS SOLR_Person;

CREATE TEMP TABLE T_SOLR_PERSON_lvl0 AS
SELECT
    pn.A AS PERSON_ID,
    pt.value AS lvl0_cs,
    pt.value AS lvl0_en
FROM PSQL__PersonNames AS pn
INNER JOIN PSQL_Text AS pt ON pn.B = pt.id;

---
--- Combine and pivot all level 1 and level 2 data
---
CREATE TEMP TABLE T_SOLR_PERSON_ALL_LVLS AS
SELECT
    PERSON_ID,
    GROUP_CONCAT(CASE WHEN SourceTable = 'ClassNames' AND lang = 'cs' THEN VALUE END, ' ') AS lvl1_cs_class,
    GROUP_CONCAT(CASE WHEN SourceTable = 'ClassNames' AND lang = 'en' THEN VALUE END, ' ') AS lvl1_en_class,
    GROUP_CONCAT(CASE WHEN SourceTable = 'PublicationNames' AND lang = 'cs' THEN VALUE END, ' ') AS lvl1_cs_pub,
    GROUP_CONCAT(CASE WHEN SourceTable = 'PublicationNames' AND lang = 'en' THEN VALUE END, ' ') AS lvl1_en_pub,
    GROUP_CONCAT(CASE WHEN SourceTable = 'ClassAnnotation' AND lang = 'cs' THEN VALUE END, ' ') AS lvl2_cs_class,
    GROUP_CONCAT(CASE WHEN SourceTable = 'ClassAnnotation' AND lang = 'en' THEN VALUE END, ' ') AS lvl2_en_class,
    GROUP_CONCAT(CASE WHEN SourceTable = 'PublicationAbstract' AND lang = 'cs' THEN VALUE END, ' ') AS lvl2_cs_pub,
    GROUP_CONCAT(CASE WHEN SourceTable = 'PublicationAbstract' AND lang = 'en' THEN VALUE END, ' ') AS lvl2_en_pub
FROM (
    -- Level 1: ClassNames
    SELECT
        c2p.B AS PERSON_ID,
        'ClassNames' AS SourceTable,
        pt.value,
        pt.lang
    FROM PSQL__ClassToPerson AS c2p
    INNER JOIN PSQL__ClassNames AS cn ON c2p.A = cn.A
    INNER JOIN PSQL_Text AS pt ON cn.B = pt.id

    UNION ALL

    -- Level 1: PublicationNames
    SELECT
        p2p.A AS PERSON_ID,
        'PublicationNames' AS SourceTable,
        pt.value,
        pt.lang
    FROM PSQL__PersonToPublication AS p2p
    INNER JOIN PSQL__PublicationNames AS pn ON p2p.B = pn.A
    INNER JOIN PSQL_Text AS pt ON pn.B = pt.id

    UNION ALL

    -- Level 2: ClassAnnotation
    SELECT
        c2p.B AS PERSON_ID,
        'ClassAnnotation' AS SourceTable,
        pt.value,
        pt.lang
    FROM PSQL__ClassToPerson AS c2p
    INNER JOIN PSQL__ClassAnnotation AS ca ON c2p.A = ca.A
    INNER JOIN PSQL_Text AS pt ON ca.B = pt.id

    UNION ALL

    -- Level 2: PublicationAbstract
    SELECT
        p2p.A AS PERSON_ID,
        'PublicationAbstract' AS SourceTable,
        pt.value,
        pt.lang
    FROM PSQL__PersonToPublication AS p2p
    INNER JOIN PSQL__PublicationAbstract AS pa ON p2p.B = pa.A
    INNER JOIN PSQL_Text AS pt ON pa.B = pt.id
) AS CombinedData
GROUP BY PERSON_ID;

---
--- Final SOLR_Person table creation
---
CREATE TABLE SOLR_Person AS
SELECT
    pp.id AS id,
    tsl0.lvl0_cs,
    tsl0.lvl0_en,
    TRIM(REPLACE(REPLACE(COALESCE(tsall.lvl1_cs_class, '') || ' ' || COALESCE(tsall.lvl1_cs_pub, ''), '  ', ' '), '  ', ' ')) AS lvl1_cs,
    TRIM(REPLACE(REPLACE(COALESCE(tsall.lvl1_en_class, '') || ' ' || COALESCE(tsall.lvl1_en_pub, ''), '  ', ' '), '  ', ' ')) AS lvl1_en,
    TRIM(REPLACE(REPLACE(COALESCE(tsall.lvl2_cs_class, '') || ' ' || COALESCE(tsall.lvl2_cs_pub, ''), '  ', ' '), '  ', ' ')) AS lvl2_cs,
    TRIM(REPLACE(REPLACE(COALESCE(tsall.lvl2_en_class, '') || ' ' || COALESCE(tsall.lvl2_en_pub, ''), '  ', ' '), '  ', ' ')) AS lvl2_en
FROM PSQL_Person AS pp
LEFT JOIN T_SOLR_PERSON_lvl0 AS tsl0 ON pp.id = tsl0.PERSON_ID
LEFT JOIN T_SOLR_PERSON_ALL_LVLS AS tsall ON pp.id = tsall.PERSON_ID
WHERE pp.type <> 'EXTERNAL_INFERRED';


DROP INDEX IF EXISTS idx_text_id;
DROP INDEX IF EXISTS idx_text_lang;

DROP INDEX IF EXISTS idx_text_id;
DROP INDEX IF EXISTS idx_text_lang;
DROP INDEX IF EXISTS idx_person_id;
DROP INDEX IF EXISTS idx_class_to_person_ab;
DROP INDEX IF EXISTS idx_person_to_publication_ab;
DROP INDEX IF EXISTS idx_class_names_ab;
DROP INDEX IF EXISTS idx_publication_names_ab;
DROP INDEX IF EXISTS idx_class_annotation_ab;
DROP INDEX IF EXISTS idx_publication_abstract_ab;
