DROP TABLE IF EXISTS SOLR_Programme;

-- programme table!
CREATE TABLE SOLR_Programme as
SELECT 
	ID as id, 
	NAME_CS as lvl0_cs, 
	NAME_EN as lvl0_en,
	GRADUATE_PROFILE_CS as lvl1_cs,
	GRADUATE_PROFILE_EN as lvl1_en
FROM STUDY_PROGRAMME;
