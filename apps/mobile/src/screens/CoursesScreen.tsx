import { coursesForChild } from '@kiyuv/content';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { BackButton, TapCard, colors, text } from '../ui';

interface Props {
  age: number;
  onPick: (courseId: string) => void;
  onBack: () => void;
}

export function CoursesScreen({ age, onPick, onBack }: Props) {
  const [premium, setPremium] = useState('');
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <BackButton onPress={onBack} />
      <Text style={text.title}>Courses</Text>
      {premium ? (
        <Text style={text.body} accessibilityLiveRegion="polite">
          {premium} is a premium course. Premium courses are coming soon. Ask a parent.
        </Text>
      ) : null}
      {coursesForChild({ age }).map((course) => (
        <TapCard
          key={course.id}
          label={`${course.name}${course.free ? '' : ', premium'}`}
          onPress={() => (course.free ? onPick(course.id) : setPremium(course.name))}
        >
          <Text style={styles.name}>
            {course.emoji} {course.name} {course.free ? '' : '⭐ Premium'}
          </Text>
          <Text style={styles.blurb}>{course.blurb}</Text>
        </TapCard>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  name: { fontSize: 18, fontWeight: '700', color: colors.text, textAlign: 'center' },
  blurb: { fontSize: 14, color: colors.muted, textAlign: 'center' },
});
