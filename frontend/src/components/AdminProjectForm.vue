<template>
  <div class="bg-white dark:bg-gray-800 rounded-lg shadow p-6 mb-6">
    <h2 class="text-xl font-bold mb-4">{{ isEditing ? 'Edit Project' : 'Tambah Project Baru' }}</h2>
    <form @submit.prevent="handleSubmit" class="space-y-4">
      <div>
        <label class="block text-sm font-medium mb-1">Judul</label>
        <input v-model="form.title" type="text" required
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      <div>
        <label class="block text-sm font-medium mb-1">Deskripsi</label>
        <textarea v-model="form.description" rows="3" required
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
      </div>
      <div>
        <label class="block text-sm font-medium mb-1">URL Gambar</label>
        <input v-model="form.image" type="text"
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      <div>
        <label class="block text-sm font-medium mb-1">Teknologi (pisahkan dengan koma)</label>
        <input v-model="techString" type="text"
          class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 outline-none" />
      </div>
      <div>
        <label class="block text-sm font-medium mb-1">Link</label>
        <input v-model="form.link" type="text"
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
import { ref, computed } from 'vue';

const emit = defineEmits(['saved']);
const ADMIN_TOKEN = 'admin-secret-token';

const isEditing = ref(false);
const editingId = ref(null);
const form = ref({ title: '', description: '', image: '', link: '' });
const techString = ref('');

async function handleSubmit() {
  const body = {
    ...form.value,
    tech: techString.value.split(',').map(t => t.trim()).filter(Boolean)
  };

  if (isEditing.value) {
    await fetch(`/api/projects/${editingId.value}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': ADMIN_TOKEN },
      body: JSON.stringify(body)
    });
  } else {
    await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': ADMIN_TOKEN },
      body: JSON.stringify(body)
    });
  }
  resetForm();
  emit('saved');
}

function resetForm() {
  form.value = { title: '', description: '', image: '', link: '' };
  techString.value = '';
  isEditing.value = false;
  editingId.value = null;
}

defineExpose({
  startEdit(proj) {
    isEditing.value = true;
    editingId.value = proj.id;
    form.value = { title: proj.title, description: proj.description, image: proj.image || '', link: proj.link || '' };
    techString.value = (proj.tech || []).join(', ');
  }
});
</script>

