<template>
  <div class="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
    <h2 class="text-xl font-bold mb-4">{{ isEditing ? 'Edit Skill' : 'Tambah Skill Baru' }}</h2>
    <form @submit.prevent="handleSubmit" class="space-y-4">
      <div>
        <label class="block text-sm font-medium mb-1">Nama Skill</label>
        <input v-model="form.name" type="text" required
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      <div>
        <label class="block text-sm font-medium mb-1">Level</label>
        <select v-model="form.level"
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none">
          <option value="Pemula">Pemula</option>
          <option value="Menengah">Menengah</option>
          <option value="Mahir">Mahir</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium mb-1">Persentase (0-100)</label>
        <input v-model.number="form.percent" type="number" min="0" max="100" required
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      <div>
        <label class="block text-sm font-medium mb-1">URL Gambar / Ikon</label>
        <input v-model="form.image" type="text"
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      <div class="flex space-x-3">
        <button type="submit"
          class="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition">
          {{ isEditing ? 'Update' : 'Simpan' }}
        </button>
        <button v-if="isEditing" type="button" @click="resetForm"
          class="px-5 py-2 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 rounded-lg transition">
          Batal
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref } from 'vue';

const emit = defineEmits(['saved']);
const ADMIN_TOKEN = 'admin-secret-token';

const isEditing = ref(false);
const editingId = ref(null);
const form = ref({ name: '', level: 'Mahir', percent: 80, image: '' });

async function handleSubmit() {
  if (isEditing.value) {
    await fetch(`/api/skills/${editingId.value}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': ADMIN_TOKEN },
      body: JSON.stringify(form.value)
    });
  } else {
    await fetch('/api/skills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': ADMIN_TOKEN },
      body: JSON.stringify(form.value)
    });
  }
  resetForm();
  emit('saved');
}

function resetForm() {
  form.value = { name: '', level: 'Mahir', percent: 80, image: '' };
  isEditing.value = false;
  editingId.value = null;
}

defineExpose({
  startEdit(skill) {
    isEditing.value = true;
    editingId.value = skill.id;
    form.value = { name: skill.name, level: skill.level, percent: skill.percent, image: skill.image || '' };
  }
});
</script>

