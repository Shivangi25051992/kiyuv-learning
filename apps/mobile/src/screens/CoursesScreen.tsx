import { coursesForChild, freeCourseCount, type Course } from '@kiyuv/content';
import type { KidProfile } from '@kiyuv/shared';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SUBJECT_COLORS } from '../../../client/src/features/play/subjectColors';
import { IconLock } from '../icons';
import { Pic } from '../Pic';
import { BackButton, Btn, Page, Sheet, TapCard, text } from '../ui';

interface Props {
  profile: KidProfile;
  onStart: (courseId: string) => void;
  onBack: () => void;
}

/** Every bonus course for the child's track, grouped by subject. */
export function CoursesScreen({ profile, onStart, onBack }: Props) {
  const [premium, setPremium] = useState<Course | null>(null);
  const courses = coursesForChild(profile);
  const groups = [...new Set(courses.map((c) => c.group))];
  return (
    <Page>
      <BackButton onPress={onBack} />
      <Text style={text.title}>Bonus courses</Text>
      <Text style={text.body}>
        {courses.length} courses to explore. {freeCourseCount(courses)} are free to play.
      </Text>
      {groups.map((group, gi) => (
        <View key={group} style={styles.group}>
          <Text style={text.heading}>{group}</Text>
          <View style={styles.grid}>
            {courses
              .filter((c) => c.group === group)
              .map((course, i) => {
                const tone = SUBJECT_COLORS[(gi * 3 + i) % SUBJECT_COLORS.length]!;
                const best = profile.topics[course.id]?.b ?? 0;
                const status = course.free ? (best > 0 ? `Best ${best}/10` : 'New') : 'Premium';
                return (
                  <TapCard
                    key={course.id}
                    label={`${course.name}. ${course.blurb}. ${course.ages}. ${status}`}
                    silent
                    onPress={() => (course.free ? onStart(course.id) : setPremium(course))}
                    style={[styles.course, { backgroundColor: tone.soft, borderColor: tone.main }]}
                  >
                    <Pic emoji={course.emoji} size={48} />
                    <Text style={[text.sub, styles.centre, { color: tone.text }]}>{course.name}</Text>
                    <Text style={[text.hint, styles.centre]}>{course.blurb}</Text>
                    <Text style={text.hint}>{course.ages}</Text>
                    <View style={styles.status}>
                      {!course.free && <IconLock size={16} color={tone.text} />}
                      <Text style={[text.strong, { color: tone.text }]}>{status}</Text>
                    </View>
                  </TapCard>
                );
              })}
          </View>
        </View>
      ))}
      {premium && (
        <Sheet title={premium.name} onClose={() => setPremium(null)}>
          <View style={styles.status}>
            <Pic emoji={premium.emoji} size={72} />
          </View>
          <Text style={text.body}>🔒 Kiyuv Premium</Text>
          <Text style={text.body}>
            This course is part of Kiyuv Premium, with {courses.length} courses to explore. Premium is not open yet. A parent
            will be able to unlock more courses here soon.
          </Text>
          <Text style={text.body}>The free courses are all yours to play right now!</Text>
          <Btn label="OK" big silent onPress={() => setPremium(null)} />
        </Sheet>
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  course: { width: '46%', gap: 6 },
  centre: { textAlign: 'center' },
  status: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5 },
});
