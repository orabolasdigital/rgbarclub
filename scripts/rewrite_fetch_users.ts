import * as fs from 'fs';

let content = fs.readFileSync('src/components/admin/AdminAcessosConfig.tsx', 'utf-8');

const startMarker = '  const fetchUsers = async () => {';
const endMarker = '  const handleSave = async (e: React.FormEvent) => {';

const startIndex = content.indexOf(startMarker);
const endIndex = content.indexOf(endMarker);

if (startIndex !== -1 && endIndex !== -1) {
  const newFetchUsers = `  const fetchUsers = async () => {
    setLoading(true);
    try {
      const { adminList, adminSave } = await import('../../utils/adminApi');
      let fetched = await adminList('admin_users');
      
      let hasHoraBola = false;
      let hasAnderson = false;
      let hasMarcelo = false;
      let hasFreela = false;

      for (const u of fetched) {
         const normalName = (u.name || '').toLowerCase();
         if (normalName.includes('hora bola') || normalName.includes('orabolas') || normalName.includes('suporte')) hasHoraBola = true;
         if (normalName.includes('anderson')) hasAnderson = true;
         if (normalName.includes('marcelo')) hasMarcelo = true;
         if (normalName.includes('freela')) hasFreela = true;
      }
      
      const allLevels = ['operacoes', 'servicos', 'configuracoes', 'paginas', 'crm', 'pdv', 'fluxos', 'site'];

      if (!hasHoraBola) {
        const docRef = await adminSave('admin_users', null, {
           name: 'Hora Bola Digital',
           email: 'orabolasdigital',
           password: '2000&Trinta5',
           role: 'admin',
           accessLevels: allLevels,
           createdAt: new Date().toISOString()
        });
        if (docRef.success) {
          fetched.push({
             id: docRef.id,
             name: 'Hora Bola Digital',
             email: 'orabolasdigital',
             password: '2000&Trinta5',
             role: 'admin',
             accessLevels: allLevels
          } as any);
        }
      }

      if (!hasAnderson) {
        const docRef = await adminSave('admin_users', null, {
           name: 'ANDERSON',
           email: 'anderson@rgbarclub.com.br',
           password: 'anderson',
           role: 'admin',
           accessLevels: allLevels,
           createdAt: new Date().toISOString()
        });
        if (docRef.success) {
          fetched.push({
             id: docRef.id,
             name: 'ANDERSON',
             email: 'anderson@rgbarclub.com.br',
             password: 'anderson',
             role: 'admin',
             accessLevels: allLevels
          } as any);
        }
      }

      if (!hasMarcelo) {
        const docRef = await adminSave('admin_users', null, {
           name: 'MARCELO',
           email: 'marcelo@rgbarclub.com.br',
           password: 'marcelo',
           role: 'admin',
           accessLevels: allLevels,
           createdAt: new Date().toISOString()
        });
        if (docRef.success) {
          fetched.push({
             id: docRef.id,
             name: 'MARCELO',
             email: 'marcelo@rgbarclub.com.br',
             password: 'marcelo',
             role: 'admin',
             accessLevels: allLevels
          } as any);
        }
      }

      if (!hasFreela) {
        const docRef = await adminSave('admin_users', null, {
           name: 'FREELA',
           email: 'freela@rgbarclub.com.br',
           password: 'freela',
           role: 'admin',
           accessLevels: allLevels,
           createdAt: new Date().toISOString()
        });
        if (docRef.success) {
          fetched.push({
             id: docRef.id,
             name: 'FREELA',
             email: 'freela@rgbarclub.com.br',
             password: 'freela',
             role: 'admin',
             accessLevels: allLevels
          } as any);
        }
      }
      
      setUsers(fetched);
    } catch(e) {
       console.error("Error fetching users", e);
    } finally {
      setLoading(false);
    }
  };

`;
  content = content.substring(0, startIndex) + newFetchUsers + content.substring(endIndex);
  fs.writeFileSync('src/components/admin/AdminAcessosConfig.tsx', content);
  console.log('Success');
} else {
  console.log('Not found');
}
