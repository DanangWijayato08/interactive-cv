<template>
  <div class="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
    <h2 class="text-xl font-bold mb-4">{{ isEditing ? 'Edit Pendidikan' : 'Tambah Pendidikan Baru' }}</h2>
    <form @submit.prevent="handleSubmit" class="space-y-4">
      <div>
        <label class="block text-sm font-medium mb-1">Periode</label>
        <input v-model="form.period" type="text" required placeholder="2023 - Sekarang"
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      <div>
        <label class="block text-sm font-medium mb-1">Institusi</label>
        <input v-model="form.institution" type="text" required
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      <div>
        <label class="block text-sm font-medium mb-1">Jurusan</label>
        <input v-model="form.major" type="text" required
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      <div>
        <label class="block text-sm font-medium mb-1">URL Gambar / Logo</label>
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
const form = ref({ period: '', institution: '', major: '', image: '' });

async function handleSubmit() {
  if (isEditing.value) {
    await fetch(`/api/education/${editingId.value}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': ADMIN_TOKEN },
      body: JSON.stringify(form.value)
    });
  } else {
    await fetch('/api/education', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': ADMIN_TOKEN },
      body: JSON.stringify(form.value)
    });
  }
  resetForm();
  emit('saved');
}

function resetForm() {
  form.value = { period: '', institution: '', major: '', image: '' };
  isEditing.value = false;
  editingId.value = null;
}

defineExpose({
  startEdit(ed) {
    isEditing.value = true;
    editingId.value = ed.id;
    form.value = { period: ed.period, institution: ed.institution, major: ed.major, image: ed.image || '' };
  }
});
</script>

