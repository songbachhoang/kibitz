import { StageEmpty } from '@/components/stage';
import { Stack } from 'expo-router';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <StageEmpty>There’s nothing here any more.</StageEmpty>
    </>
  );
}
