from app.usecase.agent_actions import SCHEMA


def test_structured_output_discriminators_have_explicit_types() -> None:
    properties = SCHEMA["properties"]
    fields = [properties["requirement_updates"]["items"]["properties"]["field"]]
    for action in properties["action"]["anyOf"]:
        fields.extend(action["properties"].values())
    for field in fields:
        if "const" in field or "enum" in field:
            assert field["type"] == "string"
