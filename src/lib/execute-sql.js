import fs from 'fs';
import { supabase } from './supabase.js';

async function executeSQLFile(filePath) {
  try {
    console.log(`Reading SQL file: ${filePath}`);
    const sqlContent = fs.readFileSync(filePath, 'utf8');
    
    // Split the SQL into separate statements
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0);
    
    console.log(`Found ${statements.length} SQL statements to execute`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      console.log(`Executing statement ${i + 1}/${statements.length}:`);
      console.log(statement.substring(0, 100) + (statement.length > 100 ? '...' : ''));
      
      // Execute each statement
      const { data, error } = await supabase.rpc('exec_sql', { sql: statement });
      
      if (error) {
        console.error(`Error executing statement: ${error.message}`);
        // Try alternative way if available
        const { data: altData, error: altError } = await supabase.rpc('execute_sql', { sql: statement });
        if (altError) {
          console.error(`Alternative method also failed: ${altError.message}`);
        } else {
          console.log('Statement executed successfully using alternative method');
        }
      } else {
        console.log('Statement executed successfully');
      }
    }
    
    console.log('SQL execution complete');
  } catch (error) {
    console.error(`Error executing SQL: ${error.message}`);
  }
}

// Self-executing function if this script is run directly
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const filePath = process.argv[2] || './supabase-form-setup.sql';
  executeSQLFile(filePath);
}

export { executeSQLFile }; 