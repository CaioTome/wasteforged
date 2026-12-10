import { ref } from 'vue';

export type RightDrawerSection = 'oracles' | 'moves' | 'reference' | 'journal';

export const showRoller = ref(false);
export const isSaving = ref(false);
export const rightDrawerOpen = ref(false);
export const activeRightSection = ref<RightDrawerSection>('oracles');
export const rightSectionTrigger = ref(0);

export const openRightDrawer = (section?: RightDrawerSection): void => {
  if (section) {
    activeRightSection.value = section;
    rightSectionTrigger.value++;
  }
  rightDrawerOpen.value = true;
};
