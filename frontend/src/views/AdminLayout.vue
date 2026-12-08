<template>
  <!-- Checking Session Loader -->
  <div
    v-if="checkingAuth"
    class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 text-gray-800 dark:text-gray-200 transition-colors duration-500"
  >
    <div class="flex flex-col items-center gap-3">
      <div class="w-10 h-10 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
      <p class="text-sm text-gray-500 dark:text-gray-400">Memverifikasi sesi admin...</p>
    </div>
  </div>

  <!-- Admin Login Gate -->
  <div
    v-else-if="!isAuthenticated"
    class="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-gray-50 via-blue-50/40 to-gray-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 text-gray-800 dark:text-gray-200 transition-colors duration-500"
  >
    <div class="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div class="px-8 pt-8 pb-6 text-center border-b border-gray-100 dark:border-gray-800">
        <div class="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-white text-2xl shadow-lg shadow-blue-500/25">
          🔐
        </div>
        <h1 class="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-blue-600 via-purple-500 to-pink-500 text-transparent bg-clip-text">
          Admin Panel Login
        </h1>
        <p class="text-xs text-gray-500 dark:text-gray-400 mt-1.5">
          Masukkan Admin Token untuk mengelola konten portofolio
        </p>
      </div>

      <form @submit.prevent="handleLogin" class="p-8 space-y-5">
        <div>
          <label
            for="admin-token-input"
            class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2"
          >
            Admin Token
          </label>
          <div class="relative">
            <input
              id="admin-token-input"
              v-model="loginToken"
              :type="showToken ? 'text' : 'password'"
              required
              autocomplete="current-password"
              placeholder="Masukkan token admin..."
              class="w-full pl-4 pr-12 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
            />
            <button
              type="button"
              @click="showToken = !showToken"
              :aria-label="showToken ? 'Sembunyikan token' : 'Tampilkan token'"
              class="absolute inset-y-0 right-0 px-3.5 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition"
            >
              <EyeOff v-if="showToken" class="w-5 h-5" />
              <Eye v-else class="w-5 h-5" />
            </button>
          </div>
        </div>

        <div
          v-if="authError"
          role="alert"
          class="px-4 py-3 rounded-xl text-sm bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/50"
        >
          {{ authError }}
        </div>

        <button
          type="submit"
          :disabled="loggingIn || !loginToken.trim()"
          class="w-full py-3 px-6 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all duration-300"
        >
          {{ loggingIn ? 'Memverifikasi...' : 'Masuk ke Dashboard' }}
        </button>

        <div class="pt-2 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <a href="/" class="hover:text-blue-600 dark:hover:text-blue-400 transition">
            ← Kembali ke Website
          </a>
          <button
            type="button"
            @click="toggleDarkMode"
            class="hover:text-blue-600 dark:hover:text-blue-400 transition"
          >
            {{ isDark ? '☀️ Mode Terang' : '🌙 Mode Gelap' }}
          </button>
        </div>
      </form>
    </div>
  </div>

  <!-- Authenticated Admin Dashboard -->
  <div
    v-else
    class="min-h-screen flex bg-gray-50 dark:bg-gray-950 text-gray-800 dark:text-gray-200 transition-colors duration-500"
  >
    <!-- Sidebar -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-40 w-64 bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 text-white transform transition-transform duration-300 md:translate-x-0 md:static md:inset-auto flex flex-col',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      ]"
    >
      <!-- Sidebar Header -->
      <div class="px-6 py-6 border-b border-gray-700/50 flex items-center gap-4">
        <img
          v-if="profile && profile.image"
          :src="profile.image"
          alt="Profile"
          class="w-12 h-12 rounded-full object-cover border-2 border-blue-500/50 flex-shrink-0"
        />
        <div class="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center border-2 border-blue-500/50 text-xl flex-shrink-0" v-else>
          👤
        </div>
        <div>
          <h2 class="text-xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 text-transparent bg-clip-text">
            Admin Panel
          </h2>
          <p class="text-xs text-gray-400 mt-0.5">Kelola portofolio Anda</p>
        </div>
      </div>

      <!-- Nav Items -->
      <nav class="flex-1 px-4 py-6 space-y-2">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          @click="activeTab = tab.key; sidebarOpen = false"
          :class="[
            'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
            activeTab === tab.key
              ? 'bg-blue-600/20 text-blue-400 shadow-lg shadow-blue-500/10'
              : 'text-gray-300 hover:bg-white/5 hover:text-white'
          ]"
        >
          <span class="text-lg">{{ tab.icon }}</span>
          {{ tab.label }}
          <span
            v-if="getCount(tab.key) > 0"
            class="ml-auto bg-blue-500/20 text-blue-300 text-xs px-2 py-0.5 rounded-full"
          >
            {{ getCount(tab.key) }}
          </span>
        </button>
      </nav>

      <!-- Sidebar Footer -->
      <div class="px-4 py-4 border-t border-gray-700/50 space-y-1">
        <a
          href="/"
          class="flex items-center gap-2 px-4 py-3 rounded-xl text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-all duration-200"
        >
          <span>🏠</span>
          Kembali ke Website
        </a>
        <button
          @click="toggleDarkMode"
          class="w-full flex items-center gap-2 px-4 py-3 rounded-xl text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-all duration-200"
        >
          <span>{{ isDark ? '☀️' : '🌙' }}</span>
          {{ isDark ? 'Mode Terang' : 'Mode Gelap' }}
        </button>
        <button
          @click="handleLogout"
          class="w-full flex items-center gap-2 px-4 py-3 rounded-xl text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all duration-200"
        >
          <LogOut class="w-4 h-4" />
          Logout
        </button>
      </div>
    </aside>

    <!-- Overlay mobile -->
    <transition name="fade">
      <div
        v-if="sidebarOpen"
        class="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 md:hidden"
        @click="sidebarOpen = false"
      ></div>
    </transition>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col min-h-screen md:ml-0">
      <!-- Top Bar -->
      <header class="sticky top-0 z-20 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <button
            @click="sidebarOpen = !sidebarOpen"
            class="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition"
          >
            <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div>
            <h1 class="text-xl font-bold text-gray-800 dark:text-white">
              {{ currentTab.icon }} {{ currentTab.label }}
            </h1>
            <p class="text-xs text-gray-500 dark:text-gray-400">{{ currentTab.description }}</p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <span class="hidden sm:inline-flex items-center gap-1.5 text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-3 py-1.5 rounded-full">
            <span class="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            Online
          </span>
          <button
            @click="handleLogout"
            class="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 transition"
          >
            <LogOut class="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </header>

      <!-- Page Content -->
      <main class="flex-1 p-6 lg:p-8">
        <!-- ===== PROJECTS TAB ===== -->
        <section v-if="activeTab === 'projects'" class="space-y-8">
          <!-- Form -->
          <div class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
            <div class="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
              <h3 class="font-semibold text-gray-800 dark:text-white">
                {{ editingProject ? '✏️ Edit Project' : '➕ Tambah Project Baru' }}
              </h3>
            </div>
            <form @submit.prevent="saveProject" class="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div class="md:col-span-2">
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Judul</label>
                <input v-model="projectForm.title" type="text" required placeholder="Nama project..."
                  class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
              </div>
              <div class="md:col-span-2">
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Deskripsi</label>
                <textarea v-model="projectForm.description" rows="3" required placeholder="Deskripsi singkat..."
                  class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition resize-none"></textarea>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Gambar</label>
                <div class="space-y-3">
                  <!-- File Upload -->
                  <label class="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition relative overflow-hidden">
                    <img v-if="projectForm.image" :src="projectForm.image" class="absolute inset-0 w-full h-full object-cover opacity-80" />
                    <div class="flex flex-col items-center justify-center pt-5 pb-6 z-10" :class="{ 'bg-black/40 rounded-lg px-3 py-2': projectForm.image }">
                      <span class="text-2xl mb-1">📁</span>
                      <p class="text-xs text-gray-500 dark:text-gray-400" :class="{ 'text-white': projectForm.image }">
                        {{ uploadingProject ? 'Mengupload...' : 'Klik untuk upload gambar' }}
                      </p>
                    </div>
                    <input type="file" class="hidden" accept="image/jpeg,image/png,image/webp,image/gif" @change="e => handleImageUpload(e, 'project')" :disabled="uploadingProject" />
                  </label>
                  <!-- URL fallback -->
                  <input v-model="projectForm.image" type="text" placeholder="atau ketik URL gambar..."
                    class="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Link</label>
                <input v-model="projectForm.link" type="text" placeholder="https://..."
                  class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
              </div>
              <div class="md:col-span-2">
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Teknologi (pisahkan dengan koma)</label>
                <input v-model="projectTechString" type="text" placeholder="Vue.js, Tailwind, Express.js"
                  class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
              </div>
              <div class="md:col-span-2 flex gap-3">
                <button type="submit"
                  class="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all duration-300">
                  {{ editingProject ? 'Update' : 'Simpan' }}
                </button>
                <button v-if="editingProject" type="button" @click="cancelEditProject"
                  class="px-6 py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl transition-all duration-300">
                  Batal
                </button>
              </div>
            </form>
          </div>

          <!-- Project Cards -->
          <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            <div
              v-for="proj in projects"
              :key="proj.id"
              class="group bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
            >
              <div class="h-44 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 overflow-hidden">
                <img v-if="proj.image" :src="proj.image" :alt="proj.title" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>
              <div class="p-5">
                <h4 class="font-bold text-gray-800 dark:text-white mb-1">{{ proj.title }}</h4>
                <p class="text-sm text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">{{ proj.description }}</p>
                <div class="flex flex-wrap gap-1.5 mb-4">
                  <span v-for="(tech, i) in (proj.tech || [])" :key="i"
                    class="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-2.5 py-0.5 text-xs rounded-full font-medium">
                    {{ tech }}
                  </span>
                </div>
                <div class="flex gap-2">
                  <button @click="startEditProject(proj)"
                    class="flex-1 px-3 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/40 transition">
                    ✏️ Edit
                  </button>
                  <button @click="deleteProject(proj.id)"
                    class="flex-1 px-3 py-2 text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition">
                    🗑️ Hapus
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- ===== SKILLS TAB ===== -->
        <section v-else-if="activeTab === 'skills'" class="space-y-8">
          <div class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
            <div class="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
              <h3 class="font-semibold text-gray-800 dark:text-white">
                {{ editingSkill ? '✏️ Edit Skill' : '➕ Tambah Skill Baru' }}
              </h3>
            </div>
            <form @submit.prevent="saveSkill" class="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Nama Skill</label>
                <input v-model="skillForm.name" type="text" required placeholder="Contoh: React.js"
                  class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Level</label>
                <select v-model="skillForm.level"
                  class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition">
                  <option value="Pemula">Pemula</option>
                  <option value="Menengah">Menengah</option>
                  <option value="Mahir">Mahir</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Persentase (0-100)</label>
                <input v-model.number="skillForm.percent" type="range" min="0" max="100"
                  class="w-full accent-blue-500" />
                <div class="text-center text-sm font-bold text-blue-500 mt-1">{{ skillForm.percent }}%</div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Gambar / Ikon</label>
                <div class="space-y-3">
                  <label class="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition relative overflow-hidden">
                    <img v-if="skillForm.image" :src="skillForm.image" class="absolute inset-0 w-full h-full object-contain p-4 opacity-80" />
                    <div class="flex flex-col items-center justify-center z-10" :class="{ 'bg-black/40 rounded-lg px-3 py-2': skillForm.image }">
                      <span class="text-xl mb-1">📁</span>
                      <p class="text-xs text-gray-500 dark:text-gray-400" :class="{ 'text-white': skillForm.image }">
                        {{ uploadingSkill ? 'Mengupload...' : 'Upload ikon' }}
                      </p>
                    </div>
                    <input type="file" class="hidden" accept="image/jpeg,image/png,image/webp,image/gif" @change="e => handleImageUpload(e, 'skill')" :disabled="uploadingSkill" />
                  </label>
                  <input v-model="skillForm.image" type="text" placeholder="atau ketik URL..."
                    class="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
                </div>
              </div>
              <div class="md:col-span-2 flex gap-3">
                <button type="submit"
                  class="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all duration-300">
                  {{ editingSkill ? 'Update' : 'Simpan' }}
                </button>
                <button v-if="editingSkill" type="button" @click="cancelEditSkill"
                  class="px-6 py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl transition-all duration-300">
                  Batal
                </button>
              </div>
            </form>
          </div>

          <!-- Skill Cards -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            <div
              v-for="skill in skills"
              :key="skill.id || skill.name"
              class="group bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-5 hover:shadow-lg hover:-translate-y-1 hover:ring-1 hover:ring-blue-400 transition-all duration-300"
            >
              <div class="flex items-center gap-3 mb-4">
                <img v-if="skill.image" :src="skill.image" :alt="skill.name" class="w-10 h-10 rounded-full object-contain ring-2 ring-blue-300 dark:ring-blue-600" />
                <div class="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold" v-else>
                  {{ skill.name?.charAt(0) }}
                </div>
                <div>
                  <h4 class="font-semibold text-gray-800 dark:text-white text-sm">{{ skill.name }}</h4>
                  <p class="text-xs text-gray-500 dark:text-gray-400">{{ skill.level }}</p>
                </div>
              </div>
              <!-- Progress Bar -->
              <div class="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-700 mb-1">
                <div class="h-2 rounded-full bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-700"
                  :style="{ width: skill.percent + '%' }"></div>
              </div>
              <p class="text-xs text-right text-gray-500 dark:text-gray-400 mb-3">{{ skill.percent }}%</p>
              <div class="flex gap-2">
                <button @click="startEditSkill(skill)"
                  class="flex-1 px-3 py-2 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/40 transition">
                  ✏️ Edit
                </button>
                <button @click="deleteSkill(skill.id)"
                  class="flex-1 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition">
                  🗑️ Hapus
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- ===== EDUCATION TAB ===== -->
        <section v-else-if="activeTab === 'education'" class="space-y-8">
          <div class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
            <div class="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
              <h3 class="font-semibold text-gray-800 dark:text-white">
                {{ editingEducation ? '✏️ Edit Pendidikan' : '➕ Tambah Pendidikan Baru' }}
              </h3>
            </div>
            <form @submit.prevent="saveEducation" class="p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Periode</label>
                <input v-model="educationForm.period" type="text" required placeholder="2023 - Sekarang"
                  class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Institusi</label>
                <input v-model="educationForm.institution" type="text" required placeholder="Nama universitas/sekolah..."
                  class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Jurusan</label>
                <input v-model="educationForm.major" type="text" required placeholder="S1 - Informatika"
                  class="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Logo</label>
                <div class="space-y-3">
                  <label class="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition relative overflow-hidden">
                    <img v-if="educationForm.image" :src="educationForm.image" class="absolute inset-0 w-full h-full object-contain p-4 opacity-80" />
                    <div class="flex flex-col items-center justify-center z-10" :class="{ 'bg-black/40 rounded-lg px-3 py-2': educationForm.image }">
                      <span class="text-xl mb-1">📁</span>
                      <p class="text-xs text-gray-500 dark:text-gray-400" :class="{ 'text-white': educationForm.image }">
                        {{ uploadingEducation ? 'Mengupload...' : 'Upload logo' }}
                      </p>
                    </div>
                    <input type="file" class="hidden" accept="image/jpeg,image/png,image/webp,image/gif" @change="e => handleImageUpload(e, 'education')" :disabled="uploadingEducation" />
                  </label>
                  <input v-model="educationForm.image" type="text" placeholder="atau ketik URL..."
                    class="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
                </div>
              </div>
              <div class="md:col-span-2 flex gap-3">
                <button type="submit"
                  class="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all duration-300">
                  {{ editingEducation ? 'Update' : 'Simpan' }}
                </button>
                <button v-if="editingEducation" type="button" @click="cancelEditEducation"
                  class="px-6 py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-xl transition-all duration-300">
                  Batal
                </button>
              </div>
            </form>
          </div>

          <!-- Education Cards -->
          <div class="space-y-4">
            <div
              v-for="ed in education"
              :key="ed.id"
              class="group bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-5 flex items-center gap-5 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300"
            >
              <div class="w-14 h-14 rounded-xl overflow-hidden bg-blue-50 dark:bg-blue-900/30 flex-shrink-0 flex items-center justify-center">
                <img v-if="ed.image" :src="ed.image" :alt="ed.institution" class="w-10 h-10 object-contain" />
                <span v-else class="text-2xl">🎓</span>
              </div>
              <div class="flex-1 min-w-0">
                <h4 class="font-bold text-gray-800 dark:text-white truncate">{{ ed.institution }}</h4>
                <p class="text-sm text-gray-500 dark:text-gray-400">{{ ed.major }}</p>
                <p class="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{{ ed.period }}</p>
              </div>
              <div class="flex gap-2 flex-shrink-0">
                <button @click="startEditEducation(ed)"
                  class="px-3 py-2 text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/40 transition">
                  ✏️ Edit
                </button>
                <button @click="deleteEducation(ed.id)"
                  class="px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition">
                  🗑️ Hapus
                </button>
              </div>
            </div>
          </div>
        </section>

        <!-- ===== PROFILE TAB ===== -->
        <section v-else-if="activeTab === 'profile'" class="space-y-8">
          <div class="bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
            <div class="px-6 py-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/50">
              <h3 class="font-semibold text-gray-800 dark:text-white">
                🖼️ Foto Profil
              </h3>
            </div>
            <div class="p-6">
              <div class="space-y-3">
                <label class="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition relative overflow-hidden">
                  <img v-if="profileForm.image" :src="profileForm.image" class="absolute inset-0 w-full h-full object-contain p-4 opacity-80" />
                  <div class="flex flex-col items-center justify-center z-10" :class="{ 'bg-black/40 rounded-lg px-3 py-2': profileForm.image }">
                    <span class="text-xl mb-1">📁</span>
                    <p class="text-xs text-gray-500 dark:text-gray-400" :class="{ 'text-white': profileForm.image }">
                      {{ uploadingProfile ? 'Mengupload...' : 'Klik untuk upload foto' }}
                    </p>
                  </div>
                  <input type="file" class="hidden" accept="image/jpeg,image/png,image/webp,image/gif" @change="e => handleImageUpload(e, 'profile')" :disabled="uploadingProfile" />
                </label>
                <input v-model="profileForm.image" type="text" placeholder="atau ketik URL foto..."
                  class="w-full px-4 py-2 text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition" />
              </div>
              <div class="mt-4 flex gap-3">
                <button @click="saveProfile" class="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white font-medium rounded-xl shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 transition-all duration-300">
                  Simpan Perubahan
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Eye, EyeOff, LogOut } from 'lucide-vue-next'
import api, {
  getAdminToken,
  setAdminToken,
  clearAdminToken,
  setUnauthorizedHandler,
  verifyAdminToken,
} from '@/lib/api'

// ===== Auth State =====
const checkingAuth = ref(true)
const isAuthenticated = ref(false)
const loginToken = ref('')
const showToken = ref(false)
const loggingIn = ref(false)
const authError = ref('')

async function handleLogin() {
  const token = loginToken.value.trim()
  if (!token) return
  loggingIn.value = true
  authError.value = ''
  try {
    await verifyAdminToken(token)
    setAdminToken(token)
    isAuthenticated.value = true
    loginToken.value = ''
    showToken.value = false
    await fetchData()
  } catch (err) {
    const status = err?.response?.status
    if (status === 401) {
      authError.value = 'Token admin salah atau tidak valid.'
    } else if (status === 429) {
      authError.value = err?.response?.data?.error || 'Terlalu banyak percobaan login. Coba lagi nanti.'
    } else {
      authError.value = 'Gagal terhubung ke server. Pastikan backend berjalan.'
    }
  } finally {
    loggingIn.value = false
  }
}

function handleLogout() {
  clearAdminToken()
  isAuthenticated.value = false
  loginToken.value = ''
  showToken.value = false
  authError.value = ''
  sidebarOpen.value = false
}

// ===== Sidebar & Theme =====
const sidebarOpen = ref(false)
const isDark = ref(false)

function toggleDarkMode() {
  isDark.value = !isDark.value
  document.documentElement.classList.toggle('dark', isDark.value)
  localStorage.setItem('theme', isDark.value ? 'dark' : 'light')
}

// ===== Tabs =====
const activeTab = ref('projects')
const tabs = [
  { key: 'projects', label: 'Projects', icon: '💼', description: 'Kelola daftar proyek portofolio' },
  { key: 'skills', label: 'Skills', icon: '⚡', description: 'Kelola keahlian dan teknologi' },
  { key: 'education', label: 'Education', icon: '🎓', description: 'Kelola riwayat pendidikan' },
  { key: 'profile', label: 'Profile', icon: '👤', description: 'Kelola foto profil' },
]
const currentTab = computed(() => tabs.find(t => t.key === activeTab.value))

// ===== Data =====
const projects = ref([])
const skills = ref([])
const education = ref([])
const profile = ref({})
const profileForm = ref({ image: '' })
const uploadingProfile = ref(false)

function getCount(key) {
  if (key === 'projects') return projects.value.length
  if (key === 'skills') return skills.value.length
  if (key === 'education') return education.value.length
  return 0
}

// ===== Fetch =====
async function fetchData() {
  const [projRes, skillRes, eduRes, profileRes] = await Promise.all([
    api.get('/api/projects'),
    api.get('/api/skills'),
    api.get('/api/education'),
    api.get('/api/profile'),
  ])
  projects.value = projRes.data
  skills.value = skillRes.data
  education.value = eduRes.data
  profile.value = profileRes.data
  if (profile.value && profile.value.image) {
    profileForm.value.image = profile.value.image
  }
}

// ===== Image Upload =====
const uploadingProject = ref(false)
const uploadingSkill = ref(false)
const uploadingEducation = ref(false)

async function handleImageUpload(event, target) {
  const file = event.target.files[0]
  if (!file) return

  // If file is larger than 1 MB, compress it client-side to reduce upload time
  const MAX_SIZE = 1 * 1024 * 1024 // 1 MB
  let uploadFile = file
  if (file.size > MAX_SIZE) {
    try {
      uploadFile = await compressImage(file)
    } catch (e) {
      console.warn('Compression failed, using original file', e)
    }
  }

  const formData = new FormData()
  formData.append('image', uploadFile)

  if (target === 'project') uploadingProject.value = true
  else if (target === 'skill') uploadingSkill.value = true
  else if (target === 'education') uploadingEducation.value = true
  else if (target === 'profile') uploadingProfile.value = true

  try {
    const { data } = await api.post('/api/upload', formData)
    if (data.url) {
      if (target === 'project') projectForm.value.image = data.url
      else if (target === 'skill') skillForm.value.image = data.url
      else if (target === 'education') educationForm.value.image = data.url
      else if (target === 'profile') profileForm.value.image = data.url
    }
  } catch (err) {
    console.error('Upload gagal:', err)
    const message = err?.response?.data?.error || err.message || 'Upload gagal'
    alert('Gagal mengupload gambar: ' + message)
  } finally {
    uploadingProject.value = false
    uploadingSkill.value = false
    uploadingEducation.value = false
    uploadingProfile.value = false
    event.target.value = ''
  }
}

// Helper: compress image using canvas (max width/height 1200px, quality 0.8)
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      URL.revokeObjectURL(url)
      const maxDim = 1200
      let { width, height } = img
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height)
        width = Math.round(width * scale)
        height = Math.round(height * scale)
      }
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      canvas.toBlob(
        blob => {
          if (blob) resolve(new File([blob], file.name, { type: file.type }))
          else reject(new Error('Canvas conversion failed'))
        },
        file.type,
        0.8
      )
    }
    img.onerror = e => {
      URL.revokeObjectURL(url)
      reject(e)
    }
    img.src = url
  })
}

// ===== Projects CRUD =====
const projectForm = ref({ title: '', description: '', image: '', link: '' })
const projectTechString = ref('')
const editingProject = ref(null)

async function saveProject() {
  const body = { ...projectForm.value, tech: projectTechString.value.split(',').map(t => t.trim()).filter(Boolean) }
  if (editingProject.value) {
    await api.put(`/api/projects/${editingProject.value}`, body)
  } else {
    await api.post('/api/projects', body)
  }
  cancelEditProject()
  await fetchData()
}
function startEditProject(proj) {
  editingProject.value = proj.id
  projectForm.value = { title: proj.title, description: proj.description, image: proj.image || '', link: proj.link || '' }
  projectTechString.value = (proj.tech || []).join(', ')
}
function cancelEditProject() {
  editingProject.value = null
  projectForm.value = { title: '', description: '', image: '', link: '' }
  projectTechString.value = ''
}
async function deleteProject(id) {
  if (!confirm('Yakin ingin menghapus project ini?')) return
  await api.delete(`/api/projects/${id}`)
  await fetchData()
}

// ===== Skills CRUD =====
const skillForm = ref({ name: '', level: 'Mahir', percent: 80, image: '' })
const editingSkill = ref(null)

async function saveSkill() {
  if (editingSkill.value) {
    await api.put(`/api/skills/${editingSkill.value}`, skillForm.value)
  } else {
    await api.post('/api/skills', skillForm.value)
  }
  cancelEditSkill()
  await fetchData()
}
function startEditSkill(skill) {
  editingSkill.value = skill.id
  skillForm.value = { name: skill.name, level: skill.level, percent: skill.percent, image: skill.image || '' }
}
function cancelEditSkill() {
  editingSkill.value = null
  skillForm.value = { name: '', level: 'Mahir', percent: 80, image: '' }
}
async function deleteSkill(id) {
  if (!confirm('Yakin ingin menghapus skill ini?')) return
  await api.delete(`/api/skills/${id}`)
  await fetchData()
}

// ===== Profile =====
async function saveProfile() {
  await api.put('/api/profile', { image: profileForm.value.image })
  await fetchData()
}

// ===== Education CRUD =====
const educationForm = ref({ period: '', institution: '', major: '', image: '' })
const editingEducation = ref(null)

async function saveEducation() {
  if (editingEducation.value) {
    await api.put(`/api/education/${editingEducation.value}`, educationForm.value)
  } else {
    await api.post('/api/education', educationForm.value)
  }
  cancelEditEducation()
  await fetchData()
}
function startEditEducation(ed) {
  editingEducation.value = ed.id
  educationForm.value = { period: ed.period, institution: ed.institution, major: ed.major, image: ed.image || '' }
}
function cancelEditEducation() {
  editingEducation.value = null
  educationForm.value = { period: '', institution: '', major: '', image: '' }
}
async function deleteEducation(id) {
  if (!confirm('Yakin ingin menghapus data pendidikan ini?')) return
  await api.delete(`/api/education/${id}`)
  await fetchData()
}

onMounted(async () => {
  const theme = localStorage.getItem('theme')
  if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    isDark.value = true
    document.documentElement.classList.add('dark')
  }

  setUnauthorizedHandler(() => {
    isAuthenticated.value = false
    authError.value = 'Sesi admin berakhir atau token tidak valid. Silakan login kembali.'
  })

  const savedToken = getAdminToken()
  if (savedToken) {
    try {
      await verifyAdminToken(savedToken)
      isAuthenticated.value = true
      await fetchData()
    } catch {
      clearAdminToken()
      isAuthenticated.value = false
    }
  }
  checkingAuth.value = false
})
</script>

<style scoped>
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
