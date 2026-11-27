class DomainError(Exception):
    code = "domain_error"
    message = "Request failed"

    def __init__(self, message: str | None = None) -> None:
        if message is not None:
            self.message = message
        super().__init__(self.message)


class ModelFailure(DomainError):
    code = "model_failure"
    message = "Language model failed"


class EmbeddingsFailure(ModelFailure):
    code = "embeddings_failure"
    message = "Embeddings service unavailable"


class DecisionFailure(ModelFailure):
    code = "decision_failure"
    message = "Decision model failed"


class InvalidQuestion(DomainError):
    code = "invalid_question"
    message = "Decision question is invalid"


class DialogueConflict(DomainError):
    code = "dialogue_conflict"
    message = "The dialogue changed. Send the message again."


class DialogueMissing(DomainError):
    code = "dialogue_missing"
    message = "The dialogue is unavailable."


class ManagedDialogue(DialogueConflict):
    code = "managed_dialogue"
    message = "The dialogue has been transferred to a manager."


class ManagerAccessDenied(DomainError):
    code = "manager_access_denied"
    message = "A valid manager access key is required."


class CatalogUnavailable(DomainError):
    code = "catalog_unavailable"
    message = "The catalog is unavailable."


class ConsultationUnavailable(DomainError):
    code = "consultation_unavailable"
    message = "Consultation storage is unavailable."


class InvalidAudio(DomainError):
    code = "invalid_audio"
    message = "A short mono PCM WAV recording is required."


class EmptySpeech(DomainError):
    code = "empty_speech"
    message = "No speech was recognized."


class SpeechUnavailable(DomainError):
    code = "speech_unavailable"
    message = "Speech recognition is unavailable."
