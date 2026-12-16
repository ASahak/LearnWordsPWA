<script setup>
import { computed, nextTick, reactive, ref, watch } from "vue";
import { LoaderCircle, Trash2 } from "@lucide/vue";
import BaseSheet from "@/components/ui/BaseSheet.vue";
import TextField from "@/components/ui/TextField.vue";
import WordExamples from "./WordExamples.vue";
import SpeakButton from "@/components/ui/SpeakButton.vue";
import { useLibraryStore } from "@/stores/library";
import { useToast } from "@/composables/useToast";
import { usePersistentRef } from "@/composables/usePersistentRef";
import { languageName, TRANSLATION_LABEL } from "@/lib/constants";
import { findDuplicate, normalize, termOf, translationOf } from "@/lib/words";
import { required } from "@/lib/validate";

const open = defineModel("open", { type: Boolean, default: false });
// null = add a new word; otherwise the word being edited
const word = defineModel("word", { type: Object, default: null });
const emit = defineEmits(["added", "deleted"]);

const library = useLibraryStore();
const toast = useToast();

const NEW_GROUP = "__new__";
const form = reactive({ term: "", translation: "", groupName: "", isLearned: false });
const errors = reactive({ term: "", translation: "" });
const newGroup = reactive({ active: false, name: "", error: "", busy: false });
const busy = ref(""); // "" | "save" | "delete"
const keepAdding = usePersistentRef("lw.keepAdding", false, (v) => typeof v === "boolean");
const termInput = ref(null);

const isEdit = computed(() => Boolean(word.value));
const lang = computed(() => library.lang);
const title = computed(() => (isEdit.value ? "Edit word" : "New word"));

const duplicate = computed(() =>
  findDuplicate(library.words, lang.value, form.term, word.value?.publication),
);

const isDirty = computed(() => {
  if (!isEdit.value) return true;
  const w = word.value;
  return (
    normalize(form.term) !== normalize(termOf(w, lang.value)) ||
    normalize(form.translation) !== normalize(translationOf(w)) ||
    (form.groupName || "") !== (w.groupName || "") ||
    form.isLearned !== Boolean(w.isLearned)
  );
});

const addedOn = computed(() =>
  word.value?.publication
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(word.value.publication)
    : "",
);

function reset() {
  const w = word.value;
  form.term = w ? termOf(w, lang.value) : "";
  form.translation = w ? translationOf(w) : "";
  form.groupName = w?.groupName ?? "";
  form.isLearned = Boolean(w?.isLearned);
  errors.term = errors.translation = "";
  Object.assign(newGroup, { active: false, name: "", error: "", busy: false });
  busy.value = "";
}

watch([open, word], ([isOpen]) => isOpen && reset(), { immediate: true });

// The word was deleted elsewhere (another device) while this sheet was open.
watch(
  () => library.words,
  (list) => {
    if (busy.value || !open.value || !word.value) return;
    if (!list.some((w) => w.publication === word.value.publication)) {
      open.value = false;
      toast.show("That word was deleted on another device.");
    }
  },
);

function onGroupChange(event) {
  if (event.target.value === NEW_GROUP) {
    newGroup.active = true;
    event.target.value = form.groupName;
  } else {
    form.groupName = event.target.value;
  }
}

async function createGroup() {
  newGroup.error = required(newGroup.name, "Enter a group name.");
  if (newGroup.error) return;
  newGroup.busy = true;
  try {
    form.groupName = await library.addGroup(newGroup.name);
    newGroup.active = false;
    newGroup.name = "";
  } catch (err) {
    newGroup.error = err.message;
  } finally {
    newGroup.busy = false;
  }
}

function editExisting() {
  word.value = duplicate.value;
}

async function save() {
  errors.term = required(form.term, `Enter the ${languageName(lang.value)} word.`);
  errors.translation = required(form.translation, "Enter the translation.");
  if (errors.term || errors.translation || duplicate.value) return;

  busy.value = "save";
  try {
    if (isEdit.value) {
      await library.updateWord(word.value.publication, {
        term: form.term,
        translation: form.translation,
        groupName: form.groupName,
        isLearned: form.isLearned,
      });
      toast.success("Changes saved");
      open.value = false;
    } else {
      const added = await library.addWord({
        term: form.term,
        translation: form.translation,
        groupName: form.groupName,
      });
      emit("added", added);
      if (keepAdding.value) {
        const keepGroup = form.groupName;
        reset();
        form.groupName = keepGroup;
        await nextTick();
        termInput.value?.$el.querySelector("input")?.focus();
      } else {
        open.value = false;
      }
    }
  } catch (err) {
    toast.error(err);
  } finally {
    busy.value = "";
  }
}

async function remove() {
  busy.value = "delete";
  try {
    const removed = await library.deleteWord(word.value.publication);
    open.value = false;
    emit("deleted", removed);
  } catch (err) {
    toast.error(err);
  } finally {
    busy.value = "";
  }
}
</script>

<template>
  <BaseSheet v-model:open="open" :title="title">
    <form id="word-form" class="form" novalidate @submit.prevent="save">
      <div>
        <div class="term-row">
          <div class="term-row__field">
            <TextField
              ref="termInput"
              v-model="form.term"
              :label="languageName(lang)"
              :placeholder="`Word in ${languageName(lang)}`"
              :error="errors.term"
              autocomplete="off"
              autocapitalize="off"
              enterkeyhint="next"
              :autofocus="!isEdit"
            />
          </div>
          <SpeakButton :text="form.term.trim()" :lang="lang" class="term-row__speak" />
        </div>
        <p v-if="duplicate" class="duplicate" role="alert">
          “{{ normalize(form.term) }}” is already in your list.
          <button type="button" class="link-btn" @click="editExisting">Open it</button>
        </p>
      </div>

      <TextField
        v-model="form.translation"
        :label="TRANSLATION_LABEL"
        :placeholder="`Translation in ${TRANSLATION_LABEL}`"
        :error="errors.translation"
        autocomplete="off"
        autocapitalize="off"
        enterkeyhint="done"
      />

      <div class="field">
        <label class="field__label" for="group-select">Group</label>
        <div v-if="newGroup.active" class="new-group">
          <input
            v-model="newGroup.name"
            class="input"
            placeholder="New group name"
            aria-label="New group name"
            :aria-invalid="newGroup.error ? 'true' : undefined"
            autofocus
            @keydown.enter.prevent="createGroup"
            @keydown.esc.stop.prevent="newGroup.active = false"
          />
          <button
            type="button"
            class="btn btn--primary"
            :disabled="newGroup.busy"
            @click="createGroup"
          >
            <LoaderCircle v-if="newGroup.busy" :size="16" class="spin" />
            Create
          </button>
          <button type="button" class="btn btn--ghost" @click="newGroup.active = false">
            Cancel
          </button>
        </div>
        <select
          v-else
          id="group-select"
          class="select"
          :value="form.groupName"
          @change="onGroupChange"
        >
          <option value="">No group</option>
          <option v-for="g in library.groups" :key="g" :value="g">{{ g }}</option>
          <option
            v-if="form.groupName && !library.groups.includes(form.groupName)"
            :value="form.groupName"
          >
            {{ form.groupName }}
          </option>
          <option :value="NEW_GROUP">+ Create new group…</option>
        </select>
        <p v-if="newGroup.error" class="field__error">{{ newGroup.error }}</p>
      </div>

      <template v-if="isEdit">
        <label class="switch">
          <input v-model="form.isLearned" type="checkbox" role="switch" />
          <span class="switch__track" aria-hidden="true"><span /></span>
          <span>I've learned this word</span>
        </label>

        <p class="meta">Added {{ addedOn }}</p>
      </template>

      <label v-else class="checkbox">
        <input v-model="keepAdding" type="checkbox" />
        Keep this open to add another word
      </label>

      <!-- Keyed by the term so a lookup for an older spelling never lingers. -->
      <WordExamples
        v-if="normalize(form.term)"
        :key="`${lang}:${normalize(form.term)}`"
        :term="form.term.trim()"
        :lang="lang"
      />
    </form>

    <template #footer>
      <button
        v-if="isEdit"
        type="button"
        class="btn btn--danger"
        :disabled="Boolean(busy)"
        @click="remove"
      >
        <LoaderCircle v-if="busy === 'delete'" :size="18" class="spin" />
        <Trash2 v-else :size="18" />
        <span class="hide-xs">Delete</span>
      </button>
      <span class="spacer" />
      <button type="button" class="btn btn--ghost" @click="open = false">Cancel</button>
      <button
        type="submit"
        form="word-form"
        class="btn btn--primary"
        :disabled="Boolean(busy) || !isDirty || Boolean(duplicate)"
      >
        <LoaderCircle v-if="busy === 'save'" :size="18" class="spin" />
        {{ isEdit ? "Save" : "Add word" }}
      </button>
    </template>
  </BaseSheet>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.term-row {
  display: flex;
  align-items: flex-end;
  gap: 4px;
}

.term-row__field {
  flex: 1;
  min-width: 0;
}

.term-row__speak {
  flex: none;
  margin-bottom: 3px;
}

.duplicate {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--danger);
}

.link-btn {
  padding: 0;
  border: none;
  background: none;
  color: var(--primary);
  font-weight: 700;
  font-size: 13px;
}

.link-btn:hover {
  text-decoration: underline;
}

.new-group {
  display: flex;
  gap: 8px;
}

.new-group .input {
  flex: 1;
  min-width: 0;
}

.switch {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 600;
  cursor: pointer;
}

.switch input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.switch__track {
  position: relative;
  flex: none;
  width: 44px;
  height: 26px;
  border-radius: 999px;
  background: var(--border);
  transition: background 0.2s;
}

.switch__track span {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  box-shadow: var(--shadow-sm);
  transition: transform 0.2s;
}

.switch input:checked + .switch__track {
  background: var(--success);
}

.switch input:checked + .switch__track span {
  transform: translateX(18px);
}

.switch input:focus-visible + .switch__track {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: var(--muted);
  cursor: pointer;
}

.checkbox input {
  width: 18px;
  height: 18px;
  accent-color: var(--primary);
}

.meta {
  margin: -4px 0 0;
  font-size: 13px;
  color: var(--muted);
}

.spacer {
  flex: 1;
}

@media (max-width: 380px) {
  .hide-xs {
    display: none;
  }
}
</style>
