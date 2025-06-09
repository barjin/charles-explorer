CREATE TABLE if not exists PSQL_Class (
	id TEXT
);

CREATE TABLE if not exists PSQL_Department (
	id TEXT
);

CREATE TABLE if not exists PSQL_Faculty (
	id TEXT
);

CREATE TABLE if not exists PSQL_Person (
	id TEXT,
	private_id TEXT,
	type TEXT
);

CREATE TABLE if not exists PSQL_Programme (
	id TEXT,
	type TEXT,
	form TEXT,
	languages TEXT
);

CREATE TABLE if not exists PSQL_Publication (
	id TEXT,
	year TEXT,
	authors TEXT,
	language TEXT
);

CREATE TABLE if not exists PSQL_Text (
	id TEXT,
	lang TEXT,
	value TEXT
);

CREATE TABLE if not exists PSQL__ClassAnnotation (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__ClassNames (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__ClassSyllabus (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__ClassToDepartment (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__ClassToFaculty (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__ClassToPerson (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__ClassToProgramme (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__DepartmentAbbreviations (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__DepartmentNames (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__DepartmentToFaculty (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__DepartmentToPerson (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__DepartmentToProgramme (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__DepartmentToPublication (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__FacultyAbbreviations (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__FacultyNames (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__FacultyToPerson (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__FacultyToProgramme (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__FacultyToPublication (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__PersonNames (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__PersonToProgramme (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__PersonToPublication (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__ProgrammeNames (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__ProgrammeProfiles (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__PublicationAbstract (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__PublicationKeywords (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__PublicationNames (
    A TEXT,
    B TEXT
);
CREATE TABLE if not exists PSQL__RelatedProgrammes (
    A TEXT,
    B TEXT
);
