// @ts-nocheck
'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

const externalSupabase = createClient(
  'https://ymoxrmmkmusmufpnjozs.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inltb3hybW1rbXVzbXVmcG5qb3pzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg1Mjk2MzEsImV4cCI6MjA5NDEwNTYzMX0.ROHmFiuTzR3iAFbnKQGUv0QJqvfTUutZI0vuC5JENQM'
);

export default function Home() {
  const [tab, setTab] = useState('dashboard');
  const [experiments, setExperiments] = useState([]);
  const [animals, setAnimals] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [observations, setObservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [dashFilter, setDashFilter] = useState(null);
  const [externalAnimals, setExternalAnimals] = useState([]);

  const currentYear = new Date().getFullYear().toString().slice(-2);

  const [expForm, setExpForm] = useState({
    exp_type: 'I',
    year: currentYear,
    title: '',
    purpose: '',
    start_date: new Date().toISOString().split('T')[0],
    researcher: '',
    notes: '',
  });
  const [form, setForm] = useState({
    exp_number: '',
    animal_id: '',
    group_name: '',
    sex: '',
    age_weeks: '',
    initial_weight: '',
    researcher: '',
    iacuc_number: '',
    registered_date: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [txForm, setTxForm] = useState({
    animal_id: '',
    treatment_date: new Date().toISOString().split('T')[0],
    drug_name: '',
    dose: '',
    route: '',
    researcher: '',
    notes: '',
  });
  const [obsForm, setObsForm] = useState({
    animal_id: '',
    observed_date: new Date().toISOString().split('T')[0],
    weight: '',
    condition: '',
    notes: '',
  });

  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    setLoading(true);
    const [e, a, t, o] = await Promise.all([
      supabase
        .from('experiments')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('animals')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('treatments')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('observations')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);
    if (e.data) setExperiments(e.data);
    if (a.data) setAnimals(a.data);
    if (t.data) setTreatments(t.data);
    if (o.data) setObservations(o.data);
    const { data: extData } = await externalSupabase
      .from('mice')
      .select('mid, sex, status, line, dob, genotype')
      .eq('status', '실험중');
    if (extData) setExternalAnimals(extData);
    setLoading(false);
  }

  function showMsg(m) {
    setMsg(m);
    setTimeout(() => setMsg(''), 2500);
  }

  async function registerExperiment() {
    if (!expForm.year) {
      alert('연도를 입력하세요.');
      return;
    }
    const prefix = expForm.exp_type === 'I' ? 'I' : 'E';
    const yr = expForm.year;
    const sameYear = experiments.filter(
      (e) => e.year === parseInt(yr) && e.exp_type === expForm.exp_type
    );
    const seq = sameYear.length + 1;
    const exp_number = `${prefix}-NS-${yr}-${seq.toString().padStart(2, '0')}`;
    const { error } = await supabase
      .from('experiments')
      .insert([
        {
          exp_number,
          exp_type: expForm.exp_type,
          year: parseInt(yr),
          seq,
          title: expForm.title,
          purpose: expForm.purpose,
          start_date: expForm.start_date,
          researcher: expForm.researcher,
          notes: expForm.notes,
          status: 'active',
        },
      ]);
    if (error) {
      alert('오류: ' + error.message);
      return;
    }
    showMsg(`시험번호 ${exp_number} 등록 완료!`);
    setExpForm({
      exp_type: 'I',
      year: currentYear,
      title: '',
      purpose: '',
      start_date: new Date().toISOString().split('T')[0],
      researcher: '',
      notes: '',
    });
    fetchAll();
  }

  async function registerAnimal() {
    if (
      !form.animal_id ||
      !form.group_name ||
      !form.sex ||
      !form.age_weeks ||
      !form.exp_number
    ) {
      alert('필수 항목을 모두 입력하세요.');
      return;
    }
    const { error } = await supabase
      .from('animals')
      .insert([
        {
          animal_id: form.animal_id,
          exp_number: form.exp_number,
          group_name: form.group_name,
          sex: form.sex,
          age_weeks: parseInt(form.age_weeks),
          initial_weight: form.initial_weight
            ? parseFloat(form.initial_weight)
            : null,
          researcher: form.researcher,
          iacuc_number: form.iacuc_number,
          registered_date: form.registered_date,
          notes: form.notes,
          status: 'active',
        },
      ]);
    if (error) {
      alert('오류: ' + error.message);
      return;
    }
    showMsg('개체 등록 완료!');
    setForm({
      exp_number: '',
      animal_id: '',
      group_name: '',
      sex: '',
      age_weeks: '',
      initial_weight: '',
      researcher: '',
      iacuc_number: '',
      registered_date: new Date().toISOString().split('T')[0],
      notes: '',
    });
    fetchAll();
  }

  async function addTreatment() {
    if (!txForm.animal_id || !txForm.drug_name) {
      alert('필수 항목을 입력하세요.');
      return;
    }
    const { error } = await supabase
      .from('treatments')
      .insert([
        {
          animal_id: txForm.animal_id,
          treatment_date: txForm.treatment_date,
          drug_name: txForm.drug_name,
          dose: txForm.dose,
          route: txForm.route,
          researcher: txForm.researcher,
          notes: txForm.notes,
        },
      ]);
    if (error) {
      alert('오류: ' + error.message);
      return;
    }
    showMsg('처치 기록 저장!');
    setTxForm({
      animal_id: '',
      treatment_date: new Date().toISOString().split('T')[0],
      drug_name: '',
      dose: '',
      route: '',
      researcher: '',
      notes: '',
    });
    fetchAll();
  }

  async function addObservation() {
    if (!obsForm.animal_id) {
      alert('개체를 선택하세요.');
      return;
    }
    const { error } = await supabase
      .from('observations')
      .insert([
        {
          animal_id: obsForm.animal_id,
          observed_date: obsForm.observed_date,
          weight: obsForm.weight ? parseFloat(obsForm.weight) : null,
          condition: obsForm.condition,
          notes: obsForm.notes,
        },
      ]);
    if (error) {
      alert('오류: ' + error.message);
      return;
    }
    showMsg('관찰 기록 저장!');
    setObsForm({
      animal_id: '',
      observed_date: new Date().toISOString().split('T')[0],
      weight: '',
      condition: '',
      notes: '',
    });
    fetchAll();
  }

  async function endAnimal(animal_id) {
    if (!confirm(`${animal_id} 실험을 종료하시겠습니까?`)) return;
    await supabase
      .from('animals')
      .update({ status: 'ended' })
      .eq('animal_id', animal_id);
    fetchAll();
  }

  async function endExperiment(exp_number) {
    if (!confirm(`${exp_number} 시험을 종료하시겠습니까?`)) return;
    await supabase
      .from('experiments')
      .update({ status: 'ended' })
      .eq('exp_number', exp_number);
    fetchAll();
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const filteredExperiments =
    dashFilter === 'upcoming'
      ? experiments.filter(
          (e) => e.start_date && new Date(e.start_date) > today
        )
      : dashFilter === 'active'
      ? experiments.filter(
          (e) => e.status === 'active' && new Date(e.start_date) <= today
        )
      : experiments;

  const unassignedAnimals = externalAnimals.filter(
    (a) => !animals.find((b) => b.animal_id === a.mid)
  );

  const activeAnimals = animals.filter((a) => a.status === 'active');
  const inp = {
    border: '1px solid #d1d5db',
    borderRadius: 6,
    padding: '7px 10px',
    fontSize: 13,
    width: '100%',
    fontFamily: 'sans-serif',
    boxSizing: 'border-box',
  };
  const lbl = {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
    display: 'block',
  };

  return (
    <div
      style={{
        fontFamily: 'sans-serif',
        maxWidth: 960,
        margin: '0 auto',
        padding: 24,
      }}
    >
      {msg && (
        <div
          style={{
            background: '#E1F5EE',
            border: '1px solid #5DCAA5',
            borderRadius: 8,
            padding: '10px 16px',
            marginBottom: 16,
            fontSize: 13,
            color: '#085041',
          }}
        >
          {msg}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          marginBottom: 24,
          borderBottom: '1px solid #e5e7eb',
          paddingBottom: 16,
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            background: '#E1F5EE',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 18,
          }}
        >
          🔬
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 16 }}>
            동물 실험 기록 대장
          </div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>
            Mouse · 바이오 R&D
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 4,
          marginBottom: 24,
          background: '#f3f4f6',
          borderRadius: 8,
          padding: 4,
        }}
      >
        {[
          ['dashboard', '대시보드'],
          ['experiment', '시험등록'],
          ['register', '개체등록'],
          ['treatment', '투여/처치'],
          ['observation', '체중/관찰'],
          ['report', '보고서'],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            style={{
              flex: 1,
              padding: '8px 0',
              borderRadius: 6,
              border: 'none',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 500,
              background: tab === key ? 'white' : 'transparent',
              color: tab === key ? '#111' : '#6b7280',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
          불러오는 중...
        </div>
      )}

      {!loading && tab === 'dashboard' && (
        <div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3,1fr)',
              gap: 12,
              marginBottom: 24,
            }}
          >
            {[
              [
                '예정된 시험',
                experiments.filter(
                  (e) => e.start_date && new Date(e.start_date) > today
                ).length,
                '#185FA5',
                'upcoming',
              ],
              [
                '진행 중인 시험',
                experiments.filter(
                  (e) =>
                    e.status === 'active' && new Date(e.start_date) <= today
                ).length,
                '#0F6E56',
                'active',
              ],
              [
                '미배정 개체',
                unassignedAnimals.length,
                '#854F0B',
                'unassigned',
              ],
            ].map(([label, val, color, key]) => (
              <div
                key={label}
                onClick={() => setDashFilter(dashFilter === key ? null : key)}
                style={{
                  background: dashFilter === key ? '#f0faf6' : '#f9fafb',
                  borderRadius: 8,
                  padding: 16,
                  cursor: 'pointer',
                  border:
                    dashFilter === key
                      ? '2px solid #0F6E56'
                      : '2px solid transparent',
                  transition: 'all 0.15s',
                }}
              >
                <div
                  style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}
                >
                  {label}
                </div>
                <div style={{ fontSize: 24, fontWeight: 600, color }}>
                  {val}
                </div>
              </div>
            ))}
          </div>

          {dashFilter === 'unassigned' ? (
            <div
              style={{
                border: '1px solid #e5e7eb',
                borderRadius: 12,
                padding: 20,
              }}
            >
              <div
                style={{
                  fontWeight: 500,
                  marginBottom: 12,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                미배정 개체 목록
                <span
                  style={{ fontSize: 12, color: '#854F0B', fontWeight: 400 }}
                >
                  · 동물관리 앱에서 실험중으로 변경된 개체
                </span>
                <span
                  onClick={() => setDashFilter(null)}
                  style={{
                    marginLeft: 'auto',
                    fontSize: 12,
                    cursor: 'pointer',
                    color: '#A32D2D',
                  }}
                >
                  ✕ 닫기
                </span>
              </div>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 13,
                }}
              >
                <thead>
                  <tr>
                    {[
                      'Ear Tag',
                      '성별',
                      '계통',
                      '생년월일',
                      '유전형',
                      '상태',
                    ].map((h) => (
                      <th
                        key={h}
                        style={{
                          textAlign: 'left',
                          padding: '8px 10px',
                          background: '#f9fafb',
                          color: '#6b7280',
                          fontSize: 11,
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {unassignedAnimals.map((a, i) => (
                    <tr key={i} style={{ borderTop: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '9px 10px', fontWeight: 500 }}>
                        {a.mid}
                      </td>
                      <td style={{ padding: '9px 10px' }}>
                        {a.sex === 'M' ? '♂ 수컷' : '♀ 암컷'}
                      </td>
                      <td style={{ padding: '9px 10px' }}>
                        <span
                          style={{
                            background: '#F3F0FF',
                            color: '#5B21B6',
                            padding: '2px 8px',
                            borderRadius: 20,
                            fontSize: 11,
                          }}
                        >
                          {a.line}
                        </span>
                      </td>
                      <td style={{ padding: '9px 10px' }}>{a.dob || '-'}</td>
                      <td style={{ padding: '9px 10px' }}>
                        <span
                          style={{
                            background: '#FFF7ED',
                            color: '#C2410C',
                            padding: '2px 8px',
                            borderRadius: 20,
                            fontSize: 11,
                          }}
                        >
                          {a.genotype || '-'}
                        </span>
                      </td>
                      <td style={{ padding: '9px 10px' }}>
                        <span
                          style={{
                            background: '#FEF9C3',
                            color: '#854F0B',
                            padding: '2px 8px',
                            borderRadius: 20,
                            fontSize: 11,
                          }}
                        >
                          미배정
                        </span>
                      </td>
                    </tr>
                  ))}
                  {unassignedAnimals.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        style={{
                          padding: '20px 10px',
                          textAlign: 'center',
                          color: '#6b7280',
                          fontSize: 13,
                        }}
                      >
                        미배정 개체가 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              style={{
                border: '1px solid #e5e7eb',
                borderRadius: 12,
                padding: 20,
              }}
            >
              <div
                style={{
                  fontWeight: 500,
                  marginBottom: 12,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                시험 목록
                {dashFilter && (
                  <span
                    style={{ fontSize: 12, color: '#0F6E56', fontWeight: 400 }}
                  >
                    ·{' '}
                    {dashFilter === 'upcoming'
                      ? '예정된 시험'
                      : '진행 중인 시험'}{' '}
                    필터 적용 중
                    <span
                      onClick={() => setDashFilter(null)}
                      style={{
                        marginLeft: 6,
                        cursor: 'pointer',
                        color: '#A32D2D',
                      }}
                    >
                      ✕ 해제
                    </span>
                  </span>
                )}
              </div>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: 13,
                }}
              >
                <thead>
                  <tr>
                    {[
                      '시험번호',
                      '구분',
                      '시험명',
                      '담당자',
                      '개시일',
                      '개체수',
                      '상태',
                    ].map((h) => (
                      <th
                        key={h}
                        style={{
                          textAlign: 'left',
                          padding: '8px 10px',
                          background: '#f9fafb',
                          color: '#6b7280',
                          fontSize: 11,
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredExperiments.map((e) => (
                    <tr key={e.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '9px 10px', fontWeight: 500 }}>
                        {e.exp_number}
                      </td>
                      <td style={{ padding: '9px 10px' }}>
                        <span
                          style={{
                            background:
                              e.exp_type === 'I' ? '#E6F1FB' : '#FAEEDA',
                            color: e.exp_type === 'I' ? '#185FA5' : '#854F0B',
                            padding: '2px 8px',
                            borderRadius: 20,
                            fontSize: 11,
                          }}
                        >
                          {e.exp_type === 'I' ? '내부' : '외부'}
                        </span>
                      </td>
                      <td style={{ padding: '9px 10px' }}>{e.title || '-'}</td>
                      <td style={{ padding: '9px 10px' }}>
                        {e.researcher || '-'}
                      </td>
                      <td style={{ padding: '9px 10px' }}>
                        {e.start_date || '-'}
                      </td>
                      <td style={{ padding: '9px 10px' }}>
                        {
                          animals.filter((a) => a.exp_number === e.exp_number)
                            .length
                        }
                        마리
                      </td>
                      <td style={{ padding: '9px 10px' }}>
                        <span
                          style={{
                            background:
                              e.status === 'active' ? '#E1F5EE' : '#FCEBEB',
                            color:
                              e.status === 'active' ? '#0F6E56' : '#A32D2D',
                            padding: '2px 8px',
                            borderRadius: 20,
                            fontSize: 11,
                          }}
                        >
                          {e.status === 'active' ? '진행중' : '종료'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredExperiments.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        style={{
                          padding: '20px 10px',
                          textAlign: 'center',
                          color: '#6b7280',
                          fontSize: 13,
                        }}
                      >
                        해당하는 시험이 없습니다.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {!loading && tab === 'experiment' && (
        <div
          style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 20 }}
        >
          <div style={{ fontWeight: 500, marginBottom: 16 }}>
            신규 시험 등록
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              marginBottom: 12,
            }}
          >
            <div>
              <span style={lbl}>시험 구분 *</span>
              <select
                style={inp}
                value={expForm.exp_type}
                onChange={(e) =>
                  setExpForm({ ...expForm, exp_type: e.target.value })
                }
              >
                <option value="I">내부 시험 (I-NS)</option>
                <option value="E">외부 시험 (E-NS)</option>
              </select>
            </div>
            <div>
              <span style={lbl}>연도 * (뒤 두자리)</span>
              <input
                style={inp}
                value={expForm.year}
                onChange={(e) =>
                  setExpForm({ ...expForm, year: e.target.value })
                }
                placeholder="예: 26"
                maxLength={2}
              />
            </div>
            <div>
              <span style={lbl}>시험명</span>
              <input
                style={inp}
                value={expForm.title}
                onChange={(e) =>
                  setExpForm({ ...expForm, title: e.target.value })
                }
                placeholder="예: 항암제 효능 평가"
              />
            </div>
            <div>
              <span style={lbl}>시험 목적</span>
              <input
                style={inp}
                value={expForm.purpose}
                onChange={(e) =>
                  setExpForm({ ...expForm, purpose: e.target.value })
                }
              />
            </div>
            <div>
              <span style={lbl}>개시일</span>
              <input
                style={inp}
                type="date"
                value={expForm.start_date}
                onChange={(e) =>
                  setExpForm({ ...expForm, start_date: e.target.value })
                }
              />
            </div>
            <div>
              <span style={lbl}>담당 연구원</span>
              <input
                style={inp}
                value={expForm.researcher}
                onChange={(e) =>
                  setExpForm({ ...expForm, researcher: e.target.value })
                }
              />
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <span style={lbl}>비고</span>
            <textarea
              style={{ ...inp, minHeight: 70, resize: 'vertical' }}
              value={expForm.notes}
              onChange={(e) =>
                setExpForm({ ...expForm, notes: e.target.value })
              }
            />
          </div>
          <div
            style={{
              background: '#f9fafb',
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
              fontSize: 13,
              color: '#6b7280',
            }}
          >
            생성될 시험번호:{' '}
            <strong style={{ color: '#111' }}>
              {expForm.exp_type}-NS-{expForm.year}-
              {(
                experiments.filter(
                  (e) =>
                    e.year === parseInt(expForm.year) &&
                    e.exp_type === expForm.exp_type
                ).length + 1
              )
                .toString()
                .padStart(2, '0')}
            </strong>
          </div>
          <div style={{ textAlign: 'right', marginBottom: 24 }}>
            <button
              onClick={registerExperiment}
              style={{
                padding: '8px 20px',
                background: '#0F6E56',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              등록
            </button>
          </div>
          <table
            style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}
          >
            <thead>
              <tr>
                {['시험번호', '구분', '시험명', '담당자', '상태', '관리'].map(
                  (h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: 'left',
                        padding: '8px 10px',
                        background: '#f9fafb',
                        color: '#6b7280',
                        fontSize: 11,
                      }}
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {experiments.map((e) => (
                <tr key={e.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '9px 10px', fontWeight: 500 }}>
                    {e.exp_number}
                  </td>
                  <td style={{ padding: '9px 10px' }}>
                    <span
                      style={{
                        background: e.exp_type === 'I' ? '#E6F1FB' : '#FAEEDA',
                        color: e.exp_type === 'I' ? '#185FA5' : '#854F0B',
                        padding: '2px 8px',
                        borderRadius: 20,
                        fontSize: 11,
                      }}
                    >
                      {e.exp_type === 'I' ? '내부' : '외부'}
                    </span>
                  </td>
                  <td style={{ padding: '9px 10px' }}>{e.title || '-'}</td>
                  <td style={{ padding: '9px 10px' }}>{e.researcher || '-'}</td>
                  <td style={{ padding: '9px 10px' }}>
                    <span
                      style={{
                        background:
                          e.status === 'active' ? '#E1F5EE' : '#FCEBEB',
                        color: e.status === 'active' ? '#0F6E56' : '#A32D2D',
                        padding: '2px 8px',
                        borderRadius: 20,
                        fontSize: 11,
                      }}
                    >
                      {e.status === 'active' ? '진행중' : '종료'}
                    </span>
                  </td>
                  <td style={{ padding: '9px 10px' }}>
                    {e.status === 'active' && (
                      <button
                        onClick={() => endExperiment(e.exp_number)}
                        style={{
                          padding: '4px 10px',
                          background: 'transparent',
                          border: '1px solid #F09595',
                          color: '#A32D2D',
                          borderRadius: 6,
                          cursor: 'pointer',
                          fontSize: 11,
                        }}
                      >
                        종료
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'register' && (
        <div
          style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 20 }}
        >
          <div style={{ fontWeight: 500, marginBottom: 16 }}>
            신규 개체 등록
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              marginBottom: 12,
            }}
          >
            <div style={{ gridColumn: '1/-1' }}>
              <span style={lbl}>시험번호 *</span>
              <select
                style={inp}
                value={form.exp_number}
                onChange={(e) =>
                  setForm({ ...form, exp_number: e.target.value })
                }
              >
                <option value="">시험번호 선택</option>
                {experiments
                  .filter((e) => e.status === 'active')
                  .map((e) => (
                    <option key={e.id} value={e.exp_number}>
                      {e.exp_number} {e.title ? `(${e.title})` : ''}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <span style={lbl}>개체번호 *</span>
              <input
                style={inp}
                value={form.animal_id}
                onChange={(e) =>
                  setForm({ ...form, animal_id: e.target.value })
                }
                placeholder="예: M-001"
              />
            </div>
            <div>
              <span style={lbl}>실험그룹 *</span>
              <input
                style={inp}
                value={form.group_name}
                onChange={(e) =>
                  setForm({ ...form, group_name: e.target.value })
                }
                placeholder="예: Control"
              />
            </div>
            <div>
              <span style={lbl}>성별 *</span>
              <select
                style={inp}
                value={form.sex}
                onChange={(e) => setForm({ ...form, sex: e.target.value })}
              >
                <option value="">선택</option>
                <option value="M">수컷 (M)</option>
                <option value="F">암컷 (F)</option>
              </select>
            </div>
            <div>
              <span style={lbl}>연령(주) *</span>
              <input
                style={inp}
                type="number"
                value={form.age_weeks}
                onChange={(e) =>
                  setForm({ ...form, age_weeks: e.target.value })
                }
                placeholder="예: 6"
              />
            </div>
            <div>
              <span style={lbl}>초기체중(g)</span>
              <input
                style={inp}
                type="number"
                value={form.initial_weight}
                onChange={(e) =>
                  setForm({ ...form, initial_weight: e.target.value })
                }
                placeholder="예: 22.5"
              />
            </div>
            <div>
              <span style={lbl}>담당 연구원</span>
              <input
                style={inp}
                value={form.researcher}
                onChange={(e) =>
                  setForm({ ...form, researcher: e.target.value })
                }
              />
            </div>
            <div>
              <span style={lbl}>IACUC 승인번호</span>
              <input
                style={inp}
                value={form.iacuc_number}
                onChange={(e) =>
                  setForm({ ...form, iacuc_number: e.target.value })
                }
              />
            </div>
            <div>
              <span style={lbl}>등록일 *</span>
              <input
                style={inp}
                type="date"
                value={form.registered_date}
                onChange={(e) =>
                  setForm({ ...form, registered_date: e.target.value })
                }
              />
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <span style={lbl}>비고</span>
            <textarea
              style={{ ...inp, minHeight: 70, resize: 'vertical' }}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
          <div style={{ textAlign: 'right', marginBottom: 24 }}>
            <button
              onClick={registerAnimal}
              style={{
                padding: '8px 20px',
                background: '#0F6E56',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              등록
            </button>
          </div>
          <table
            style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}
          >
            <thead>
              <tr>
                {[
                  '시험번호',
                  '개체번호',
                  '성별',
                  '연령',
                  '그룹',
                  '상태',
                  '관리',
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: 'left',
                      padding: '8px 10px',
                      background: '#f9fafb',
                      color: '#6b7280',
                      fontSize: 11,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {animals.map((a) => (
                <tr key={a.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                  <td
                    style={{
                      padding: '9px 10px',
                      fontSize: 11,
                      color: '#6b7280',
                    }}
                  >
                    {a.exp_number || '-'}
                  </td>
                  <td style={{ padding: '9px 10px', fontWeight: 500 }}>
                    {a.animal_id}
                  </td>
                  <td style={{ padding: '9px 10px' }}>
                    {a.sex === 'M' ? '♂' : '♀'}
                  </td>
                  <td style={{ padding: '9px 10px' }}>{a.age_weeks}주</td>
                  <td style={{ padding: '9px 10px' }}>{a.group_name}</td>
                  <td style={{ padding: '9px 10px' }}>
                    <span
                      style={{
                        background:
                          a.status === 'active' ? '#E1F5EE' : '#FCEBEB',
                        color: a.status === 'active' ? '#0F6E56' : '#A32D2D',
                        padding: '2px 8px',
                        borderRadius: 20,
                        fontSize: 11,
                      }}
                    >
                      {a.status === 'active' ? '진행중' : '종료'}
                    </span>
                  </td>
                  <td style={{ padding: '9px 10px' }}>
                    {a.status === 'active' && (
                      <button
                        onClick={() => endAnimal(a.animal_id)}
                        style={{
                          padding: '4px 10px',
                          background: 'transparent',
                          border: '1px solid #F09595',
                          color: '#A32D2D',
                          borderRadius: 6,
                          cursor: 'pointer',
                          fontSize: 11,
                        }}
                      >
                        종료
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'treatment' && (
        <div
          style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 20 }}
        >
          <div style={{ fontWeight: 500, marginBottom: 16 }}>
            투여/처치 기록
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              marginBottom: 12,
            }}
          >
            <div>
              <span style={lbl}>개체번호 *</span>
              <select
                style={inp}
                value={txForm.animal_id}
                onChange={(e) =>
                  setTxForm({ ...txForm, animal_id: e.target.value })
                }
              >
                <option value="">선택</option>
                {activeAnimals.map((a) => (
                  <option key={a.id} value={a.animal_id}>
                    {a.animal_id} ({a.exp_number || '-'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span style={lbl}>처치일 *</span>
              <input
                style={inp}
                type="date"
                value={txForm.treatment_date}
                onChange={(e) =>
                  setTxForm({ ...txForm, treatment_date: e.target.value })
                }
              />
            </div>
            <div>
              <span style={lbl}>약물/시약명 *</span>
              <input
                style={inp}
                value={txForm.drug_name}
                onChange={(e) =>
                  setTxForm({ ...txForm, drug_name: e.target.value })
                }
                placeholder="예: PBS"
              />
            </div>
            <div>
              <span style={lbl}>투여 용량</span>
              <input
                style={inp}
                value={txForm.dose}
                onChange={(e) => setTxForm({ ...txForm, dose: e.target.value })}
                placeholder="예: 10 mg/kg"
              />
            </div>
            <div>
              <span style={lbl}>투여 경로</span>
              <select
                style={inp}
                value={txForm.route}
                onChange={(e) =>
                  setTxForm({ ...txForm, route: e.target.value })
                }
              >
                <option value="">선택</option>
                <option>경구 (PO)</option>
                <option>복강내 (IP)</option>
                <option>정맥 (IV)</option>
                <option>피하 (SC)</option>
                <option>근육내 (IM)</option>
              </select>
            </div>
            <div>
              <span style={lbl}>담당자</span>
              <input
                style={inp}
                value={txForm.researcher}
                onChange={(e) =>
                  setTxForm({ ...txForm, researcher: e.target.value })
                }
              />
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <span style={lbl}>비고</span>
            <textarea
              style={{ ...inp, minHeight: 70, resize: 'vertical' }}
              value={txForm.notes}
              onChange={(e) => setTxForm({ ...txForm, notes: e.target.value })}
            />
          </div>
          <div style={{ textAlign: 'right', marginBottom: 24 }}>
            <button
              onClick={addTreatment}
              style={{
                padding: '8px 20px',
                background: '#0F6E56',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              저장
            </button>
          </div>
          <table
            style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}
          >
            <thead>
              <tr>
                {['처치일', '개체번호', '약물', '용량', '경로', '담당자'].map(
                  (h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: 'left',
                        padding: '8px 10px',
                        background: '#f9fafb',
                        color: '#6b7280',
                        fontSize: 11,
                      }}
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {treatments.map((t) => (
                <tr key={t.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '9px 10px' }}>{t.treatment_date}</td>
                  <td style={{ padding: '9px 10px', fontWeight: 500 }}>
                    {t.animal_id}
                  </td>
                  <td style={{ padding: '9px 10px' }}>{t.drug_name}</td>
                  <td style={{ padding: '9px 10px' }}>{t.dose || '-'}</td>
                  <td style={{ padding: '9px 10px' }}>{t.route || '-'}</td>
                  <td style={{ padding: '9px 10px' }}>{t.researcher || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'observation' && (
        <div
          style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 20 }}
        >
          <div style={{ fontWeight: 500, marginBottom: 16 }}>
            체중/관찰 기록
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              marginBottom: 12,
            }}
          >
            <div>
              <span style={lbl}>개체번호 *</span>
              <select
                style={inp}
                value={obsForm.animal_id}
                onChange={(e) =>
                  setObsForm({ ...obsForm, animal_id: e.target.value })
                }
              >
                <option value="">선택</option>
                {activeAnimals.map((a) => (
                  <option key={a.id} value={a.animal_id}>
                    {a.animal_id} ({a.exp_number || '-'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span style={lbl}>측정일 *</span>
              <input
                style={inp}
                type="date"
                value={obsForm.observed_date}
                onChange={(e) =>
                  setObsForm({ ...obsForm, observed_date: e.target.value })
                }
              />
            </div>
            <div>
              <span style={lbl}>체중(g)</span>
              <input
                style={inp}
                type="number"
                value={obsForm.weight}
                onChange={(e) =>
                  setObsForm({ ...obsForm, weight: e.target.value })
                }
                placeholder="예: 24.3"
              />
            </div>
            <div>
              <span style={lbl}>전신 상태</span>
              <select
                style={inp}
                value={obsForm.condition}
                onChange={(e) =>
                  setObsForm({ ...obsForm, condition: e.target.value })
                }
              >
                <option value="">선택</option>
                <option>정상</option>
                <option>경미한 이상</option>
                <option>중등도 이상</option>
                <option>중증</option>
              </select>
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <span style={lbl}>관찰 소견</span>
            <textarea
              style={{ ...inp, minHeight: 70, resize: 'vertical' }}
              value={obsForm.notes}
              onChange={(e) =>
                setObsForm({ ...obsForm, notes: e.target.value })
              }
            />
          </div>
          <div style={{ textAlign: 'right', marginBottom: 24 }}>
            <button
              onClick={addObservation}
              style={{
                padding: '8px 20px',
                background: '#0F6E56',
                color: 'white',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              저장
            </button>
          </div>
          <table
            style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}
          >
            <thead>
              <tr>
                {['측정일', '개체번호', '체중(g)', '전신상태', '관찰소견'].map(
                  (h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: 'left',
                        padding: '8px 10px',
                        background: '#f9fafb',
                        color: '#6b7280',
                        fontSize: 11,
                      }}
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {observations.map((o) => (
                <tr key={o.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '9px 10px' }}>{o.observed_date}</td>
                  <td style={{ padding: '9px 10px', fontWeight: 500 }}>
                    {o.animal_id}
                  </td>
                  <td style={{ padding: '9px 10px' }}>{o.weight || '-'}g</td>
                  <td style={{ padding: '9px 10px' }}>{o.condition || '-'}</td>
                  <td
                    style={{
                      padding: '9px 10px',
                      fontSize: 12,
                      color: '#6b7280',
                    }}
                  >
                    {o.notes || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && tab === 'report' && (
        <div
          style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 20 }}
        >
          <div style={{ fontWeight: 500, marginBottom: 16 }}>
            실험 요약 보고서
          </div>
          <div
            style={{
              background: '#f9fafb',
              borderRadius: 8,
              padding: 16,
              marginBottom: 16,
            }}
          >
            {[
              ['보고서 생성일', new Date().toLocaleDateString('ko-KR')],
              ['전체 시험 수', `${experiments.length}건`],
              [
                '진행 중 시험',
                `${experiments.filter((e) => e.status === 'active').length}건`,
              ],
              ['전체 등록 개체', `${animals.length}마리`],
              ['총 처치 기록', `${treatments.length}건`],
              ['총 관찰 기록', `${observations.length}건`],
            ].map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '7px 0',
                  borderBottom: '1px solid #e5e7eb',
                  fontSize: 13,
                }}
              >
                <span style={{ color: '#6b7280' }}>{k}</span>
                <span style={{ fontWeight: 500 }}>{v}</span>
              </div>
            ))}
          </div>
          <div style={{ fontWeight: 500, marginBottom: 12 }}>시험별 현황</div>
          <table
            style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}
          >
            <thead>
              <tr>
                {[
                  '시험번호',
                  '구분',
                  '시험명',
                  '개체수',
                  '처치횟수',
                  '관찰횟수',
                  '상태',
                ].map((h) => (
                  <th
                    key={h}
                    style={{
                      textAlign: 'left',
                      padding: '8px 10px',
                      background: '#f9fafb',
                      color: '#6b7280',
                      fontSize: 11,
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {experiments.map((e) => (
                <tr key={e.id} style={{ borderTop: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '9px 10px', fontWeight: 500 }}>
                    {e.exp_number}
                  </td>
                  <td style={{ padding: '9px 10px' }}>
                    <span
                      style={{
                        background: e.exp_type === 'I' ? '#E6F1FB' : '#FAEEDA',
                        color: e.exp_type === 'I' ? '#185FA5' : '#854F0B',
                        padding: '2px 8px',
                        borderRadius: 20,
                        fontSize: 11,
                      }}
                    >
                      {e.exp_type === 'I' ? '내부' : '외부'}
                    </span>
                  </td>
                  <td style={{ padding: '9px 10px' }}>{e.title || '-'}</td>
                  <td style={{ padding: '9px 10px' }}>
                    {
                      animals.filter((a) => a.exp_number === e.exp_number)
                        .length
                    }
                    마리
                  </td>
                  <td style={{ padding: '9px 10px' }}>
                    {
                      treatments.filter((t) =>
                        animals.find(
                          (a) =>
                            a.animal_id === t.animal_id &&
                            a.exp_number === e.exp_number
                        )
                      ).length
                    }
                    건
                  </td>
                  <td style={{ padding: '9px 10px' }}>
                    {
                      observations.filter((o) =>
                        animals.find(
                          (a) =>
                            a.animal_id === o.animal_id &&
                            a.exp_number === e.exp_number
                        )
                      ).length
                    }
                    건
                  </td>
                  <td style={{ padding: '9px 10px' }}>
                    <span
                      style={{
                        background:
                          e.status === 'active' ? '#E1F5EE' : '#FCEBEB',
                        color: e.status === 'active' ? '#0F6E56' : '#A32D2D',
                        padding: '2px 8px',
                        borderRadius: 20,
                        fontSize: 11,
                      }}
                    >
                      {e.status === 'active' ? '진행중' : '종료'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
