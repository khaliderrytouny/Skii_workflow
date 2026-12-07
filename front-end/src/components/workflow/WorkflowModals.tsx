import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import type { Department, UserRole } from '../../types';
import {
  addDaysISO,
  DEPARTMENTS,
  getActiveCollaborators,
  getSpaceById,
  RESOURCE_CATEGORIES,
} from '../../utils/workflow';
import { Button, FormField, inputCls, Modal } from '../ui/Primitives';
import type { WorkflowModalIntent } from './WorkflowAllViews';

export const WorkflowModals: React.FC<{
  intent: WorkflowModalIntent;
  onClose: () => void;
}> = ({ intent, onClose }) => {
  const {
    wf,
    currentUser,
    weekISO,
    publishMessage,
    createUser,
    editUser,
    resetUserPassword,
    saveSpace,
    addResource,
    createWorkflowTask,
    createTemplate,
    notify,
  } = useApp();

  // Message state
  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [msgLinks, setMsgLinks] = useState('');
  const [msgAud, setMsgAud] = useState<string[]>(['all']);

  // User state
  const [uName, setUName] = useState('');
  const [uEmail, setUEmail] = useState('');
  const [uPw, setUPw] = useState('');
  const [uRole, setURole] = useState<UserRole>('team');
  const [uDept, setUDept] = useState<Department>('Social Media');
  const [uOn, setUOn] = useState<number>(1);

  // Space state
  const [spName, setSpName] = useState('');
  const [spDesc, setSpDesc] = useState('');
  const [spMembers, setSpMembers] = useState<number[]>([]);

  // Resource state
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resCat, setResCat] = useState<string>(RESOURCE_CATEGORIES[0]);
  const [resVis, setResVis] = useState('all');
  const [resDesc, setResDesc] = useState('');

  // Task / Template state
  const [tUid, setTUid] = useState<number>(0);
  const [tTitle, setTTitle] = useState('');
  const [tDetail, setTDetail] = useState('');
  const [tDue, setTDue] = useState(addDaysISO(weekISO, 4));
  const [tSpaces, setTSpaces] = useState<number[]>([]);

  const collabs = wf ? getActiveCollaborators(wf) : [];
  const activeSpaces = wf ? wf.spaces.filter((s) => s.on === 1) : [];

  useEffect(() => {
    if (!intent) return;
    if (intent.type === 'msg') {
      setMsgTitle('');
      setMsgBody('');
      setMsgLinks('');
      setMsgAud(['all']);
    } else if (intent.type === 'user') {
      setUName('');
      setUEmail('');
      setUPw('');
      setURole('team');
      setUDept('Social Media');
    } else if (intent.type === 'edit') {
      setUName(intent.user.name);
      setUEmail(intent.user.email);
      setURole(intent.user.role);
      setUDept((intent.user.dept || 'Social Media') as Department);
      setUOn(intent.user.on);
    } else if (intent.type === 'reset') {
      setUPw('');
    } else if (intent.type === 'space') {
      const existing =
        intent.spaceId && wf ? getSpaceById(wf, intent.spaceId) : undefined;
      setSpName(existing?.name ?? '');
      setSpDesc(existing?.desc ?? '');
      setSpMembers(existing?.m ?? []);
    } else if (intent.type === 'res') {
      setResTitle('');
      setResUrl('');
      setResCat(RESOURCE_CATEGORIES[0]);
      setResVis('all');
      setResDesc('');
    } else if (intent.type === 'task' || intent.type === 'tpl') {
      setTUid(collabs[0]?.id ?? 0);
      setTTitle('');
      setTDetail('');
      setTDue(addDaysISO(weekISO, 4));
      setTSpaces([]);
    }
  }, [intent]);

  if (!intent || !wf || !currentUser) return null;

  const toggleToken = (list: string[], token: string) =>
    list.includes(token) ? list.filter((x) => x !== token) : [...list, token];

  const toggleNum = (list: number[], id: number) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  const titleMap: Record<NonNullable<WorkflowModalIntent>['type'], string> = {
    msg: 'Nouvelle communication',
    user: 'Créer un compte',
    edit: intent.type === 'edit' ? `Modifier ${intent.user.name}` : '',
    reset: 'Réinitialiser le mot de passe',
    space:
      intent.type === 'space'
        ? `${intent.spaceId ? 'Modifier le' : 'Nouveau'} ${
            intent.kind === 'project' ? 'projet' : 'groupe'
          }`
        : '',
    res: 'Ajouter une ressource Drive',
    task: 'Attribuer une action clé',
    tpl: 'Nouveau modèle récurrent',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (intent.type === 'msg') {
        await publishMessage({
          title: msgTitle,
          body: msgBody,
          links: msgLinks,
          audiences: msgAud,
        });
      } else if (intent.type === 'user') {
        await createUser({
          name: uName,
          email: uEmail,
          password: uPw,
          role: uRole,
          dept: uDept,
        });
      } else if (intent.type === 'edit') {
        await editUser({
          id: intent.user.id,
          name: uName,
          email: uEmail,
          dept: uDept,
          role: uRole,
          on: uOn,
        });
      } else if (intent.type === 'reset') {
        await resetUserPassword(intent.user.id, uPw);
      } else if (intent.type === 'space') {
        await saveSpace({
          id: intent.spaceId,
          kind: intent.kind,
          name: spName,
          desc: spDesc,
          members: spMembers,
        });
      } else if (intent.type === 'res') {
        await addResource({
          title: resTitle,
          url: resUrl,
          cat: resCat,
          vis: resVis,
          desc: resDesc,
        });
      } else if (intent.type === 'task') {
        await createWorkflowTask({
          uid: tUid,
          title: tTitle,
          detail: tDetail,
          due: tDue,
          sp: tSpaces,
        });
      } else if (intent.type === 'tpl') {
        await createTemplate({
          uid: tUid,
          title: tTitle,
          detail: tDetail,
          sp: tSpaces,
        });
      }
      onClose();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Erreur', 'error');
    }
  };

  return (
    <Modal open onClose={onClose} title={titleMap[intent.type]} wide>
      <form onSubmit={handleSubmit} className="space-y-4">
        {intent.type === 'msg' && (
          <>
            <FormField label="Sujet">
              <input
                className={inputCls}
                value={msgTitle}
                onChange={(e) => setMsgTitle(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Destinataires">
              <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-subtle)] p-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={msgAud.includes('all')}
                    onChange={() => setMsgAud((a) => toggleToken(a, 'all'))}
                  />
                  Toutes les équipes
                </label>
                {DEPARTMENTS.map((d) => (
                  <label key={d} className="flex cursor-pointer items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={msgAud.includes(`dept:${d}`)}
                      onChange={() => setMsgAud((a) => toggleToken(a, `dept:${d}`))}
                    />
                    Pôle · {d}
                  </label>
                ))}
                {activeSpaces.map((s) => (
                  <label key={s.id} className="flex cursor-pointer items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={msgAud.includes(`space:${s.id}`)}
                      onChange={() => setMsgAud((a) => toggleToken(a, `space:${s.id}`))}
                    />
                    {s.kind === 'project' ? 'Projet' : 'Groupe'} · {s.name}
                  </label>
                ))}
                {collabs.map((u) => (
                  <label key={u.id} className="flex cursor-pointer items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={msgAud.includes(`person:${u.id}`)}
                      onChange={() => setMsgAud((a) => toggleToken(a, `person:${u.id}`))}
                    />
                    {u.name}
                  </label>
                ))}
              </div>
            </FormField>
            <FormField label="Message">
              <textarea
                className={inputCls}
                rows={4}
                value={msgBody}
                onChange={(e) => setMsgBody(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Liens (un par ligne)">
              <textarea
                className={inputCls}
                rows={2}
                value={msgLinks}
                onChange={(e) => setMsgLinks(e.target.value)}
                placeholder="https://drive.google.com/..."
              />
            </FormField>
          </>
        )}

        {(intent.type === 'user' || intent.type === 'edit') && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Nom et prénom">
                <input
                  className={inputCls}
                  value={uName}
                  onChange={(e) => setUName(e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Email">
                <input
                  className={inputCls}
                  type="email"
                  value={uEmail}
                  onChange={(e) => setUEmail(e.target.value)}
                  required
                />
              </FormField>
            </div>
            {intent.type === 'user' && (
              <FormField label="Mot de passe initial (12 car. min.)">
                <input
                  className={inputCls}
                  type="password"
                  value={uPw}
                  onChange={(e) => setUPw(e.target.value)}
                  required
                />
              </FormField>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {currentUser.role === 'ceo' && (
                <FormField label="Rôle">
                  <select
                    className={inputCls}
                    value={uRole}
                    onChange={(e) => setURole(e.target.value as UserRole)}
                  >
                    <option value="team">Collaborateur</option>
                    <option value="ro">Responsable opérationnel</option>
                    {intent.type === 'user' && <option value="ceo">CEO</option>}
                  </select>
                </FormField>
              )}
              <FormField label="Pôle (collaborateurs)">
                <select
                  className={inputCls}
                  value={uDept}
                  onChange={(e) => setUDept(e.target.value as Department)}
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </FormField>
              {intent.type === 'edit' && currentUser.role === 'ceo' && (
                <FormField label="Statut accès">
                  <select
                    className={inputCls}
                    value={uOn}
                    onChange={(e) => setUOn(Number(e.target.value))}
                  >
                    <option value={1}>Actif</option>
                    <option value={0}>Désactivé</option>
                  </select>
                </FormField>
              )}
            </div>
          </>
        )}

        {intent.type === 'reset' && (
          <FormField label="Nouveau mot de passe (12 car. min.)">
            <input
              className={inputCls}
              type="password"
              value={uPw}
              onChange={(e) => setUPw(e.target.value)}
              required
            />
          </FormField>
        )}

        {intent.type === 'space' && (
          <>
            <FormField label="Nom de l’espace">
              <input
                className={inputCls}
                value={spName}
                onChange={(e) => setSpName(e.target.value)}
                required
              />
            </FormField>
            <FormField label="Description">
              <textarea
                className={inputCls}
                rows={3}
                value={spDesc}
                onChange={(e) => setSpDesc(e.target.value)}
              />
            </FormField>
            <FormField label="Membres">
              <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-subtle)] p-3 sm:grid-cols-2">
                {collabs.map((u) => (
                  <label key={u.id} className="flex cursor-pointer items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={spMembers.includes(u.id)}
                      onChange={() => setSpMembers((m) => toggleNum(m, u.id))}
                    />
                    {u.name} · {u.dept}
                  </label>
                ))}
              </div>
            </FormField>
          </>
        )}

        {intent.type === 'res' && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Nom de la ressource">
                <input
                  className={inputCls}
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Lien HTTPS">
                <input
                  className={inputCls}
                  type="url"
                  placeholder="https://drive.google.com/..."
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  required
                />
              </FormField>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField label="Catégorie">
                <select
                  className={inputCls}
                  value={resCat}
                  onChange={(e) => setResCat(e.target.value)}
                >
                  {RESOURCE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="Visibilité">
                <select
                  className={inputCls}
                  value={resVis}
                  onChange={(e) => setResVis(e.target.value)}
                >
                  <option value="all">Toutes les équipes</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={`dept:${d}`}>
                      Pôle · {d}
                    </option>
                  ))}
                  {activeSpaces.map((s) => (
                    <option key={s.id} value={`space:${s.id}`}>
                      {s.kind === 'project' ? 'Projet' : 'Groupe'} · {s.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
            <FormField label="Description">
              <textarea
                className={inputCls}
                rows={3}
                value={resDesc}
                onChange={(e) => setResDesc(e.target.value)}
              />
            </FormField>
          </>
        )}

        {(intent.type === 'task' || intent.type === 'tpl') && (
          <>
            {collabs.length === 0 ? (
              <div className="rounded-xl border border-amber-500/20 bg-[var(--accent-amber-soft)] px-3.5 py-3 text-xs text-[var(--accent-amber)]">
                Aucun collaborateur actif pour le moment. Créez d&apos;abord un compte
                collaborateur dans le module Administration.
              </div>
            ) : (
              <FormField label="Collaborateur">
                <select
                  className={inputCls}
                  value={tUid}
                  onChange={(e) => setTUid(Number(e.target.value))}
                  required
                >
                  {collabs.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} · {u.dept}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
            <FormField label="Intitulé">
              <input
                className={inputCls}
                value={tTitle}
                onChange={(e) => setTTitle(e.target.value)}
                required
              />
            </FormField>
            <FormField label={intent.type === 'task' ? 'Résultat attendu' : 'Consignes'}>
              <textarea
                className={inputCls}
                rows={3}
                value={tDetail}
                onChange={(e) => setTDetail(e.target.value)}
              />
            </FormField>
            {intent.type === 'task' && (
              <FormField label="Échéance">
                <input
                  className={inputCls}
                  type="date"
                  value={tDue}
                  onChange={(e) => setTDue(e.target.value)}
                  required
                />
              </FormField>
            )}
            {activeSpaces.length > 0 && (
              <FormField label="Projets / groupes associés (le collaborateur doit en être membre)">
                <div className="grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto rounded-xl border border-[var(--border-subtle)] p-3 sm:grid-cols-2">
                  {activeSpaces.map((s) => (
                    <label key={s.id} className="flex cursor-pointer items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={tSpaces.includes(s.id)}
                        onChange={() => setTSpaces((sp) => toggleNum(sp, s.id))}
                      />
                      {s.kind === 'project' ? 'Projet' : 'Groupe'} · {s.name}
                    </label>
                  ))}
                </div>
              </FormField>
            )}
          </>
        )}

        <div className="hairline-t flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit">Enregistrer</Button>
        </div>
      </form>
    </Modal>
  );
};
