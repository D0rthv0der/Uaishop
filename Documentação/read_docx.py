import zipfile
import xml.etree.ElementTree as ET
import sys

def read_docx(path):
    try:
        with zipfile.ZipFile(path) as docx:
            xml_content = docx.read('word/document.xml')
        
        tree = ET.fromstring(xml_content)
        
        # Word documents are namespaced
        ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
        
        text = []
        for p in tree.findall('.//w:p', namespaces=ns):
            # For each paragraph, find all runs and texts
            texts = [node.text for node in p.findall('.//w:t', namespaces=ns) if node.text]
            if texts:
                text.append(''.join(texts))
            else:
                text.append('') # empty line for paragraphs without text
                
        return '\n'.join(text)
    except Exception as e:
        return str(e)

if __name__ == '__main__':
    print(read_docx(sys.argv[1]).encode('utf-8').decode('utf-8'))
