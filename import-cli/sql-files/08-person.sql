DELETE from PSQL_Person where 1=1;
DELETE from PSQL__PersonNames where 1=1;
DELETE from PSQL__DepartmentToPerson where 1=1;
DELETE from PSQL__FacultyToPerson where 1=1;
DELETE from PSQL__PersonToPublication where 1=1;

CREATE TEMP TABLE INTERNAL_PEOPLE AS
    select * from person where PERSON_ID in (
    select distinct TEACHER_ID from CLASS where length(TEACHER_ID) > 0
    union
    select distinct GARANT_ID from STUDY_PROGRAMME where length(garant_id) > 0
    union
    select distinct PERSON_ID from PUBLICATION_AUTHOR_ALL where length(PERSON_ID) > 0);


CREATE TEMP TABLE EXTERNAL_AUTHORS AS
    SELECT 
        rowid || '-' || replace(replace(replace(lower("PERSON_NAME"),' ', '-'), '.', '-'), ',', '-') || '-' || "PUBLICATION_ID" AS "PERSON_ID", 
        "PERSON_NAME" 
    FROM 
        "PUBLICATION_AUTHOR_ALL" 
    WHERE length("PERSON_ID") = 0;

CREATE TEMP TABLE ALL_PEOPLE as
SELECT 
        PERSON_ID, 
        PERSON_NAME, 
        PERSON_WHOIS_ID, 
        CASE 
            WHEN TYPE = 'U' THEN 'INTERNAL'
            WHEN TYPE = 'E' THEN 'EXTERNAL'
            ELSE 'OTHER'
        END as TYPE
    FROM 
        INTERNAL_PEOPLE
    UNION
    SELECT 
        PERSON_ID, 
        PERSON_NAME, 
        PERSON_ID as PERSON_WHOIS_ID, 
        'EXTERNAL_INFERRED' as TYPE
    FROM
        EXTERNAL_AUTHORS;

INSERT INTO PSQL_Person(id, private_id, type)
SELECT 
    PERSON_WHOIS_ID, 
    PERSON_ID, 
    TYPE
FROM
    ALL_PEOPLE;

WITH MaxTextID AS (
    SELECT COALESCE(MAX(id + 0), 0) AS max_id FROM PSQL_Text
)
INSERT INTO PSQL__PersonNames(A, B)
SELECT PERSON_WHOIS_ID, ROWID + (SELECT max_id FROM MaxTextID) AS text_id
FROM ALL_PEOPLE;

WITH MaxTextID AS (
    SELECT COALESCE(MAX(id + 0), 0) AS max_id FROM PSQL_Text
)
INSERT INTO PSQL_Text(id, lang, value)
SELECT ROWID + (SELECT max_id FROM MaxTextID) AS text_id, 'en', PERSON_NAME
FROM ALL_PEOPLE;

INSERT INTO PSQL__PersonToPublication(A, B)
SELECT DISTINCT
    rowid || '-' || replace(replace(replace(lower("PERSON_NAME"),' ', '-'), '.', '-'), ',', '-') || '-' || "PUBLICATION_ID" as PERSON_ID,
    PUBLICATION_ID
FROM
    PUBLICATION_AUTHOR_ALL
WHERE length(PERSON_ID) = 0 AND PUBLICATION_ID in (SELECT id FROM PSQL_PUBLICATION);

INSERT INTO PSQL__PersonToPublication(A, B)
SELECT DISTINCT
    PERSON_WHOIS_ID,
    PUBLICATION_ID
FROM
    (SELECT * FROM PUBLICATION_AUTHOR_ALL WHERE length(PERSON_ID) > 0) INNER JOIN ALL_PEOPLE USING (PERSON_ID)
WHERE length(PERSON_WHOIS_ID) > 0 AND PUBLICATION_ID in (SELECT id FROM PSQL_PUBLICATION);

CREATE TEMP TABLE T_PSQL__DepartmentToPerson AS
SELECT PSQL__ClassToDepartment.B as A, PSQL__ClassToPerson.B as B
FROM PSQL__ClassToPerson
LEFT JOIN PSQL__ClassToDepartment ON PSQL__ClassToDepartment.A = PSQL__ClassToPerson.A
where PSQL__ClassToDepartment.B is not null;

CREATE TEMP TABLE T_PSQL__FacultyToPerson AS
SELECT PSQL__ClassToFaculty.B as A, PSQL__ClassToPerson.B as B
FROM PSQL__ClassToPerson
LEFT JOIN PSQL__ClassToFaculty ON PSQL__ClassToFaculty.A = PSQL__ClassToPerson.A
where PSQL__ClassToFaculty.B is not null;

INSERT INTO T_PSQL__DepartmentToPerson(A, B)
SELECT PSQL__DepartmentToProgramme.A, PSQL__PersonToProgramme.A
FROM PSQL__PersonToProgramme
LEFT JOIN PSQL__DepartmentToProgramme ON PSQL__DepartmentToProgramme.B = PSQL__PersonToProgramme.B
where PSQL__DepartmentToProgramme.B is not null;

INSERT INTO T_PSQL__FacultyToPerson(A, B)
SELECT PSQL__FacultyToProgramme.A, PSQL__PersonToProgramme.A
FROM PSQL__PersonToProgramme
LEFT JOIN PSQL__FacultyToProgramme ON PSQL__FacultyToProgramme.B = PSQL__PersonToProgramme.B
where PSQL__FacultyToProgramme.B is not null;

CREATE TEMP TABLE T_PeopleWithDepartments as 
SELECT B
FROM T_PSQL__DepartmentToPerson;

CREATE TEMP TABLE T_PeopleWithFaculties as
SELECT B
FROM T_PSQL__FacultyToPerson;

INSERT INTO T_PSQL__DepartmentToPerson(A, B)
SELECT PSQL__DepartmentToPublication.A as A, PSQL__PersonToPublication.A as B
FROM PSQL__PersonToPublication
LEFT JOIN PSQL__DepartmentToPublication ON PSQL__DepartmentToPublication.B = PSQL__PersonToPublication.B
where PSQL__DepartmentToPublication.B is not null and PSQL__PersonToPublication.A not in (SELECT B FROM T_PeopleWithDepartments);

INSERT INTO T_PSQL__FacultyToPerson(A, B)
SELECT PSQL__FacultyToPublication.A as A, PSQL__PersonToPublication.A as B
FROM PSQL__PersonToPublication
LEFT JOIN PSQL__FacultyToPublication ON PSQL__FacultyToPublication.B = PSQL__PersonToPublication.B
where PSQL__FacultyToPublication.A is not null and PSQL__PersonToPublication.A not in (SELECT B FROM T_PeopleWithFaculties);

INSERT INTO PSQL__DepartmentToPerson(A, B)
SELECT DISTINCT A, B
FROM T_PSQL__DepartmentToPerson;

INSERT INTO PSQL__FacultyToPerson(A, B)
SELECT DISTINCT A, B
FROM T_PSQL__FacultyToPerson;


DROP TABLE INTERNAL_PEOPLE;
DROP TABLE EXTERNAL_AUTHORS;
DROP TABLE ALL_PEOPLE;
DROP TABLE T_PSQL__DepartmentToPerson;
DROP TABLE T_PSQL__FacultyToPerson;
DROP TABLE T_PeopleWithDepartments;
