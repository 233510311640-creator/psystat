PsyStat fictional stress questionnaire example
================================================

Purpose
-------
This CSV is practice data for the PsyStat private beta. Every record is fictional.
It contains no real people, research participants, or personal data.

File
----
psystat-stress-example.csv
30 fictional participants; one header row; one participant per row.

Codebook
--------
Participant_ID  Fictional identifier (F001 through F030); nominal/identifier
Age_Group       Fictional age-band category; nominal
Study_Year      Fictional study year (1 through 4); ordinal
Study_Mode      Fictional enrolment mode; nominal
Stress_1 to Stress_10
                Fictional questionnaire items; ordinal or scale/numeric for scoring

Questionnaire configuration
---------------------------
Valid response range: 1 to 5
Missing-value code: 99
Reverse-scored items: Stress_4, Stress_5, Stress_7, Stress_8
Suggested completion threshold: 80%
Suggested score for the beta task: total score

Reverse-scoring formula
-----------------------
minimum + maximum - original response
For this 1-5 example: 6 - original response.

Important
---------
This is not a validated psychological instrument. Its items are represented only by
column labels because the dataset exists to test software workflow, not to measure
stress or support research, clinical, diagnostic, or educational conclusions.
