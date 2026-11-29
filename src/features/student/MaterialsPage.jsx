import { FolderOpen } from 'lucide-react';
import { AsyncContent, Card, EmptyState, FilterSelect, PageHeader } from '@/components';
import { MaterialRow } from '@/features/shared/materials/MaterialRow';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useFetch } from '@/hooks/useFetch';
import { useListQuery } from '@/hooks/useListQuery';

/** Group materials by course, then by module (course-wide material first). */
function groupByCourse(materials) {
  const courses = new Map();
  for (const m of materials) {
    if (!courses.has(m.courseId)) courses.set(m.courseId, { id: m.courseId, title: m.courseTitle, modules: new Map() });
    const modules = courses.get(m.courseId).modules;
    const key = m.moduleId ?? 0;
    if (!modules.has(key)) modules.set(key, { id: key, title: m.moduleTitle ?? 'Whole course', items: [] });
    modules.get(key).items.push(m);
  }
  return [...courses.values()].map((c) => ({ ...c, modules: [...c.modules.values()] }));
}

/** Slides, notes, readings and links your professors share in your courses. */
export default function MaterialsPage() {
  useDocumentTitle('Course Materials');
  const { query, apiQuery, update } = useListQuery();
  const all = useFetch('/student/materials');
  const state = useFetch('/student/materials', { courseId: apiQuery.courseId });
  const courseOptions = [...new Map((all.data ?? []).map((m) => [m.courseId, m.courseTitle])).entries()];

  return (
    <>
      <PageHeader title="Course Materials" subtitle="Slides, notes, readings and links shared by your professors." />
      {courseOptions.length > 1 && (
        <div className="toolbar" style={{ padding: 0, marginBottom: 'var(--gutter)' }}>
          <FilterSelect
            label="Course"
            allLabel="All my courses"
            value={query.courseId}
            onChange={(courseId) => update({ courseId })}
            options={courseOptions.map(([id, title]) => ({ value: id, label: title }))}
          />
        </div>
      )}
      <AsyncContent state={state}>
        {(materials) =>
          materials.length ? (
            <div className="stack">
              {groupByCourse(materials).map((c) => (
                <Card key={c.id} title={c.title} icon={FolderOpen}>
                  {c.modules.map((mod) => (
                    <div key={mod.id} style={{ marginBottom: 12 }}>
                      <h3 className="module-section__title">{mod.title}</h3>
                      {mod.items.map((x) => (
                        <MaterialRow key={x.id} material={x} path={`/student/materials/${x.id}/file`} />
                      ))}
                    </div>
                  ))}
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <EmptyState icon={FolderOpen} title="No course material yet" message="Material your professors share appears here." />
            </Card>
          )
        }
      </AsyncContent>
    </>
  );
}
