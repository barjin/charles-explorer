delete from PSQL_Text where 1=1;
delete from PSQL_Department where 1=1;
delete from PSQL_Class where 1=1;
delete from PSQL_Faculty where 1=1;
delete from PSQL_Publication where 1=1;
delete from PSQL_Programme where 1=1;
delete from PSQL_Person where 1=1;

INSERT INTO PSQL_Department(id) SELECT DISTINCT DEPT_ID FROM DEPARTMENT;
INSERT INTO PSQL_Class(id) SELECT DISTINCT CLASS_ID FROM CLASS;
INSERT INTO PSQL_Faculty(id) SELECT DISTINCT FACULTY_ID FROM FACULTY;
INSERT INTO PSQL_Publication(id, year, authors, language) 
	SELECT 
		PUBLICATION_ID, 
		MAX(PUB_YEAR) AS PUB_YEAR, 
		"", 
		'cs' 
	FROM (
		SELECT PUBLICATION_ID, PUB_YEAR FROM PUBLICATION
		UNION ALL
		SELECT PUBLICATION_ID, NULL AS PUB_YEAR FROM PUBLICATION_KEYWORDS
	) AS combined_publications
	GROUP BY PUBLICATION_ID;
INSERT INTO PSQL_Programme(id, type, form, languages) 
	SELECT DISTINCT STUDY_PROGRAMME.ID, P_TYPE, P_FORM, concat('{', JAZYK, '}') FROM STUDY_PROGRAMME;
