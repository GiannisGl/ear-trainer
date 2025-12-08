# CodeCamp Notes

# Process

- Using only vibe coding (Cursor.ai with agent mode) I implemented an interval visualizer, an interval trainer, a (not so working) pitch matcher, and a virtual keyboard.
- In the first part I focused primarily on getting the right functionality in a prototype exploration way
    - Sometimes I needed to specify (again) where each component should be visualized, because the agent just put them in a strange way, even if in the feature description it was mentioned where to put the visual component
    - I did not had/care to adapt any style details, since the generated style was good enough, and I was mostly focused on functionality.
- In the second part I checked the code and instructed the agent to clean it, by giving specific instructions, since a general cleanup prompt was not very successful. 
    - e.g. I prompted to remove duplicate code and use reusable parts in all the various components that had the same/similar functionality.
    - 

# AI IDE notes
## Some things I noticed during prompting:
	- I usually prompted general instructions, at most 2-3 instructions, with the aim to get all implemented
	- Sometimes the agent missed some detail
    - Sometimes the agent generated code that did not compile
    - Sometimes the agent added non-working features, but compilable
        - e.g. created a canvas and a method to visualize in the canvas, but the visualization was not triggered
    - Sometimes the agent broke a feature/functionality when added a new one.
    - After prompting the agent to fix whatever error I found, it would fix it usually
        - There were some cases where multiple prompts were needed.
    - Sometimes the agent picked up itself related changes, e.g. adding the effect of a button that I prompted for, but sometimes it did not pick up the implied functionality, e.g. restricting the list of possible answered when the user selected fewer options/intervals to train on.
    - Related edge case handling is not picked up. E.g. when the list of possible intervals is updated, but the user has started the interval training then the answers are restricted, but the game is not reset, so that the user cannot select the missing correct one anymore.
    - I did not get the agent to understand more high level reasoning
        - e.g. I had already implemented a virtual keyboard but with a limited number of keys/notes, when I prompted the agent to use the two lowest rows of an english keyboard to expand the virtual keyboard mapping. The result was that it sequentially used the first row and then the second one, instead of using the first row for the white keys and the second row for the black keys. such context was missing. I did not try to add more context, but I specified the exact keys and their sequence to use for the notes (without specifying all notes) and it worked.