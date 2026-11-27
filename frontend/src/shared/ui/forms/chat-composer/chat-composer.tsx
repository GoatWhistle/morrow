import { type FormEvent, type Ref, useId, useRef } from "react"
import { useTranslation } from "../../../i18n"
import { Button } from "../../primitives/button/button"
import { Icon } from "../../primitives/icon/icon"
import styles from "./chat-composer.module.css"
import { useDictation } from "./use-dictation"
import { VoiceWaveform } from "./voice-waveform"

interface ChatComposerProps {
  readonly draftVersion?: number
  readonly value: string
  readonly label: string
  readonly placeholder: string
  readonly sendLabel: string
  readonly maxLength: number
  readonly inputRef: Ref<HTMLTextAreaElement>
  readonly readOnly: boolean
  readonly pending: boolean
  readonly onChange: (value: string) => void
  readonly onSend: () => void
}

interface DictationButtonProps {
  readonly voice: ReturnType<typeof useDictation>
  readonly buttonRef: Ref<HTMLButtonElement>
  readonly disabled: boolean
}

function DictationButton({ voice, buttonRef, disabled }: DictationButtonProps) {
  const { t } = useTranslation()
  if (!voice.available) return null
  const recording = voice.phase === "recording"
  const label = t(recording ? "common:voice.stop" : "common:voice.start")
  return (
    <Button
      ref={buttonRef}
      className={styles.mic}
      variant={recording ? "primary" : "ghost"}
      aria-label={label}
      title={label}
      aria-pressed={recording}
      pending={voice.phase === "opening" || voice.phase === "processing"}
      disabled={disabled}
      onClick={() => void voice.toggle()}
    >
      <Icon name={recording ? "stop-recording" : "mic"} />
    </Button>
  )
}

export function ChatComposer({
  draftVersion = 0,
  value,
  label,
  placeholder,
  sendLabel,
  maxLength,
  inputRef,
  readOnly,
  pending,
  onChange,
  onSend,
}: ChatComposerProps) {
  const { t } = useTranslation()
  const id = useId()
  const mic = useRef<HTMLButtonElement>(null)
  const voiceBlocked = readOnly || pending || value.length >= maxLength
  const voice = useDictation(voiceBlocked, draftVersion, (text) => {
    const separator = value && !/\s$/u.test(value) ? " " : ""
    onChange(`${value}${separator}${text}`.slice(0, maxLength))
  })
  const dictating = voice.phase !== "idle"
  const recording = voice.phase === "recording"
  const voiceStatus = voice.phase !== "idle" ? t(`common:voice.${voice.phase}`) : null
  const disabled = readOnly || dictating || value.trim() === ""

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!disabled && !pending) onSend()
  }

  return (
    <footer className={styles.footer}>
      <form
        className={styles.form}
        data-recording={recording || undefined}
        onSubmit={submit}
        onKeyDown={(event) => {
          if (event.key === "Escape" && dictating) {
            event.preventDefault()
            event.stopPropagation()
            voice.cancel()
          }
        }}
      >
        <label className="visually-hidden" htmlFor={id}>
          {label}
        </label>
        <textarea
          id={id}
          ref={inputRef}
          className={styles.input}
          value={value}
          readOnly={readOnly || dictating}
          rows={1}
          maxLength={maxLength}
          onChange={(event) => onChange(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
            event.preventDefault()
            event.currentTarget.form?.requestSubmit()
          }}
          placeholder={placeholder}
          hidden={recording}
        />
        {recording ? (
          <>
            <Button
              className={styles.mic}
              variant="secondary"
              aria-label={t("common:voice.cancel")}
              title={t("common:voice.cancel")}
              onClick={() => {
                voice.cancel()
                mic.current?.focus()
              }}
            >
              <Icon name="close" />
            </Button>
            <VoiceWaveform analyser={voice.analyser} />
          </>
        ) : null}
        <DictationButton voice={voice} buttonRef={mic} disabled={voiceBlocked} />
        {recording ? null : (
          <Button
            className={styles.send}
            type="submit"
            aria-label={sendLabel}
            title={sendLabel}
            pending={pending}
            disabled={disabled}
          >
            <Icon name="up" />
          </Button>
        )}
      </form>
      {voiceStatus ? (
        <p className={styles.voiceStatus} role="status">
          {voiceStatus}
        </p>
      ) : null}
      {voice.error ? (
        <p className={styles.voiceStatus} role="alert">
          {t(voice.error)}
        </p>
      ) : null}
    </footer>
  )
}
