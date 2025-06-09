CREATE INDEX IF NOT EXISTS idx_text_id ON PSQL_Text(id);
CREATE INDEX IF NOT EXISTS idx_text_lang ON PSQL_Text(lang);

DROP TABLE IF EXISTS SOLR_Class;

-- class table!
CREATE TABLE SOLR_Class as 
SELECT 
	CLASS_ID as id,
	CLASS_NAME_CS as lvl0_cs, 
	CLASS_NAME_EN as lvl0_en,
	ANNOTATION_CS as lvl1_cs,
	ANNOTATION_EN as lvl1_en,
	SYLABUS_CS as lvl2_cs,
	SYLABUS_EN as lvl2_en
FROM CLASS;
