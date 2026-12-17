-- This file contains sql statements that update the database data based on user requests. 
-- All the statements in this file should be idempotent and not raise errors in any case (silent fail at most).

-- doc. PaedDr. Zdeněk Konopásek Ph.D. doesn't have affiliation with the Faculty of Humanities - the existing classes are some remnant of the old system - we can remove the affiliation.
DELETE FROM "_FacultyToPerson" WHERE "B"='1845501456778964';
UPDATE "Person" SET "type"='EXTERNAL' WHERE "id"='1845501456778964';

DELETE FROM "Class" WHERE "id"='YDA203';
DELETE FROM "Class" WHERE "id"='YDA229';

-- Mgr. Bohuslav Rejzl recently got his Ph.D. degree and asked up to update his name
UPDATE "Text" SET "value"='Mgr. Bohuslav Rejzl Ph.D.' where id = (SELECT "B" FROM "_PersonNames" where "A"='1946885852496982');

-- Tomáš Javorský is not affiliated to 1. LF UK and neither is his publication
DELETE FROM "_FacultyToPerson" WHERE "B"='1630416799286523' AND "A"='11110';
DELETE FROM "_FacultyToPublication" WHERE "B"='638254' AND "A"='11110';

-- Jan Makovský pointed out a typo in the title of his publication
UPDATE "Text" SET "value"='Marquis de l''Hospital and Analysis of the infinitely small' where id in (SELECT "B" FROM "_PublicationNames" where "A"='644374') and lang='en';
-- [todo] Unfortunately, we don't have CTS in the database, so we cannot update his affiliation. We should add it in the future.
-- Same with Konopasek from above

-- Lidka Lisá is not affiliated to 1. LF UK, nor FTVS
DELETE FROM "_FacultyToPerson" WHERE "B"='1509133676819129';
-- Add affiliation to 2. LF UK
INSERT INTO "_FacultyToPerson" ("A", "B") VALUES ('11130', '1509133676819129');

-- Lenka Kleinová is affiliated to 1. LF UK, and not internal
DELETE FROM "_FacultyToPerson" WHERE "B" = '1043353526485602';
INSERT INTO "_FacultyToPerson" ("A", "B") VALUES ('11110', '1043353526485602');
UPDATE "Person" SET "type" = 'EXTERNAL' WHERE id = '1043353526485602';

-- Update the related publications as well.
UPDATE "_FacultyToPublication" SET "A" = '11110' WHERE "A" = '11510' AND "B" = '620427';
DELETE FROM "_FacultyToPublication" WHERE "A" = '11510' AND "B" = '604088';

