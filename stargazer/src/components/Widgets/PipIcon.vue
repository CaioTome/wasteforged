<template>
  <img
    v-if="fo4Url"
    :src="fo4Url"
    class="pip-icon"
    :class="{ 'pip-icon--glow': glow }"
    :style="{ width: size, height: size }"
    alt=""
    aria-hidden="true"
  />
  <q-icon v-else :name="name" :size="size" aria-hidden="true" />
</template>

<script lang="ts">
import { computed, defineComponent } from 'vue';
import { getFo4IconUrl } from 'src/lib/fo4Icons';

export default defineComponent({
  name: 'PipIcon',
  props: {
    name: {
      type: String,
      required: true,
    },
    size: {
      type: String,
      default: '20px',
    },
    glow: {
      type: Boolean,
      default: true,
    },
  },
  setup(props) {
    const fo4Url = computed<string | null>(() => {
      if (!props.name.startsWith('fo4:')) return null;
      return getFo4IconUrl(props.name);
    });

    return { fo4Url };
  },
});
</script>

<style lang="scss" scoped>
.pip-icon {
  display: inline-block;
  object-fit: contain;
  vertical-align: middle;
  flex-shrink: 0;
  filter: url(#pipboy-phosphor);
}

.pip-icon--glow {
  filter: url(#pipboy-phosphor) drop-shadow(0 0 3px var(--pip-glow));
}
</style>
