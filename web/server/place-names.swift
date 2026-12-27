import Foundation
import NaturalLanguage

let data = FileHandle.standardInput.readDataToEndOfFile()
let text = String(decoding: data.prefix(30000), as: UTF8.self)
let tagger = NLTagger(tagSchemes: [.nameType])
tagger.string = text
var names: [String] = []
tagger.enumerateTags(in: text.startIndex..<text.endIndex, unit: .word, scheme: .nameType,
                     options: [.omitWhitespace, .omitPunctuation, .joinNames]) { tag, range in
    if tag == .placeName {
        let name = String(text[range])
        if !names.contains(name) { names.append(name) }
    }
    return names.count < 12
}
FileHandle.standardOutput.write(try JSONEncoder().encode(names))
