import os
from dotenv import load_dotenv

load_dotenv()

CONNECTION_STRING = os.getenv("POSTGRESQL_CONNECTION_STRING", "")

RETRIEVE_ALL_MEMBERS_QUERY = "SELECT * FROM members;"

RETRIEVE_MEMBER_BY_ID_QUERY = "SELECT * FROM members WHERE id=%s;"

RETRIEVE_MEMBERS_IDS_BY_TREE_ID_QUERY = "SELECT id FROM members WHERE tree_id=%s;"

RETRIEVE_RELATIONSHIP_MAP_BY_ID_QUERY = "SELECT name, relationship_map FROM trees WHERE id=%s;"

RETRIEVE_ALL_TREES_QUERY = "SELECT id, name FROM trees;"

UPDATE_TREE_QUERY = "UPDATE trees SET name=%s, relationship_map = %s WHERE id = %s;"

DELETE_MEMBERS_BY_TREE_ID_QUERY = "DELETE FROM members WHERE tree_id = %s;"

INSERT_MEMBER_QUERY = """
    INSERT INTO members 
        (first_name, last_name, gender, isBloodRelative, isAncestor) 
    VALUES
        (%s, %s, %s, %s, %s) RETURNING id;
    """

INSERT_RELATIONSHIP_MAP_QUERY = """
    INSERT INTO trees 
        (name, relationship_map) 
    VALUES
        (%s, %s) RETURNING id;
    """

UPDATE_MEMBER_PARENTS_AND_PARTNERS_QUERY = "UPDATE members SET isAncestor = %s, father = %s, mother = %s, partners = %s::jsonb, tree_id = %s WHERE id = %s;"
