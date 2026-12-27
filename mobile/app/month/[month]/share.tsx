import { MonthPage } from '@/components/month-pages';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { APP_NAME } from '@/lib/brand';
import { useMonth } from '@/lib/month';
import { PICTURE_WIDTH, sharePicture } from '@/lib/share';
import { isMonth, MIN_GAMES, monthName, reportPages, type ReportPage } from '@lib/report';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { Share2 } from 'lucide-react-native';
import * as React from 'react';
import { ActivityIndicator, Image, ScrollView, useWindowDimensions, View } from 'react-native';

// One page of the month as a picture, shown as it will go out. The pages have nobody's name on them.

export default function ShareMonth() {
  const { month, page } = useLocalSearchParams<{ month: string; page: string }>();
  if (!isMonth(month)) return <Redirect href="/" />;
  return <Loaded month={month} page={page as ReportPage} />;
}

function Loaded({ month, page }: { month: string; page: ReportPage }) {
  const { view } = useMonth(month, false);
  const window = useWindowDimensions();
  const picture = React.useRef<View>(null);
  const [height, setHeight] = React.useState(0);
  const [drawing, setDrawing] = React.useState(false);
  const [error, setError] = React.useState<string>();
  if (!view || !reportPages(view.report, !!view.best, MIN_GAMES, true).includes(page)) return <Redirect href={{ pathname: '/month/[month]', params: { month } }} />;

  const width = Math.min(window.width - 64, height ? (Math.max(300, window.height - 330) * PICTURE_WIDTH) / height : Infinity);
  const scale = width / PICTURE_WIDTH;
  async function send() {
    setDrawing(true);
    setError(undefined);
    try {
      await sharePicture(picture);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t work. Try again.');
    }
    setDrawing(false);
  }
  return (
    <ScrollView contentContainerClassName="gap-4 px-4 pb-10 pt-1" contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: 'Share' }} />
      <View className="self-center overflow-hidden rounded-2xl border border-border" style={{ width, height: height * scale || undefined }}>
        <View style={{ width: PICTURE_WIDTH, transformOrigin: 'top left', transform: [{ scale }] }}>
          <View ref={picture} collapsable={false} className="gap-5 bg-background p-6" onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
            <MonthPage page={page} view={view} width={PICTURE_WIDTH - 48} picture />
            <View className="flex-row items-center justify-between">
              <Text allowFontScaling={false} className="text-sm font-bold text-muted-foreground">
                My {monthName(month)} in chess
              </Text>
              <View className="flex-row items-center gap-2">
                <Image source={require('@/assets/images/icon.png')} style={{ width: 26, height: 26, borderRadius: 7 }} />
                <Text allowFontScaling={false} className="font-black">
                  {APP_NAME}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>
      <Button onPress={send} disabled={drawing || !height}>
        {drawing ? <ActivityIndicator size="small" /> : <Icon as={Share2} size={20} className="text-primary-foreground" />}
        <Text>Share picture</Text>
      </Button>
      <Text className="text-center text-sm text-muted-foreground">No player's name is in it.</Text>
      {error && <Text className="text-center text-sm text-destructive">{error}</Text>}
    </ScrollView>
  );
}
